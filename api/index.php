<?php
require 'dummy-gemini.php';
require 'utils.php';

$allowed_origins = [
    "http://localhost:3014",
    "https://cvtailor.adcrew.us"
];

// Get the Origin of the request
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$test_mode = $_GET["test"] ?? 0;
$debug = "";

// Check if origin is allowed
if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
    header("Access-Control-Allow-Credentials: true"); // needed if using sessions/cookies
} else {
    // Reject any other origin
    http_response_code(403);
    exit(json_encode([
        "error" => "Forbidden: Origin not allowed",
        "origin" => $origin
    ]));
}

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$session_time_out = $test_mode ? 600 : 1800;
$session_idle_reset_time = $test_mode ? 60 : 600;

session_set_cookie_params([
    'samesite' => 'None',
    'secure'   => true,
    'httponly' => true,
]);
ini_set('session.gc_maxlifetime', $session_time_out);
session_start();

if (isset($_SESSION['last_active']) && (time() - $_SESSION['last_active']) > $session_idle_reset_time) {
    $_SESSION = [];
}
$_SESSION['last_active'] = time();

$API_KEY = "GEMINI_API_KEY";
$MODEL = "gemini-3-flash-preview";
$API_VERSION = "API_VERSION"; //ENV variable

if (isset($_POST['reset']) && $_POST['reset'] == 1) {
    // Fully clear PHP session
    $_SESSION = [];
    exit;
}

if (!isset($_SESSION["phaseState"])) {
    $_SESSION["phaseState"] = [
        "current" => 1,
        "jdProvided" => false,
        "motivationAnswered" => false,
        "cvProvided" => false,
        "coverLetterDone" => false
    ];
}

if (!isset($_SESSION["chatHistory"])) {
    $_SESSION["chatHistory"] = [];
}

if (!isset($_SESSION["pinnedContext"])) {
    $_SESSION["pinnedContext"] = "";
}

$SYSTEM_INSTRUCTION = file_get_contents("system_instruction.txt");

function detectPhaseAdvance($response, &$state)
{
    global $debug;
    $debug .= "Now in phase " . $state["current"] . ", input = " . substr($response, 0, 24) . "... ";
    switch ($state["current"]) {
        case 1:
            $debug .= "Check form json_branding...";
            if (strpos($response, "json_branding") !== false) {
                $debug .= "Found";
                $state["jdProvided"] = true;
                return 2;
            }
            break;
        case 2:
            $debug .= "Check form json_stage_motivation...";
            if (strpos($response, "json_stage_motivation") !== false) {
                $debug .= "Found";
                $state["motivationAnswered"] = true;
                return 3;
            }
            break;
        case 3:
            $debug .= "Check form json_cv...";
            if (strpos($response, "json_cv") !== false) {
                $debug .= "Found";
                $state["cvProvided"] = true;
                return 4;
            }
            break;
        case 4:
            $debug .= "Check form json_cover_letter...";
            if (strpos($response, "json_cover_letter") !== false) {
                $debug .= "Found";
                $state["coverLetterDone"] = true;
                return 5;
            }
            break;
        default:
            return 5;
            $debug .= "Undefined state case.";
            break;
    }
    $debug .= "==> Not found!";
    return $state["current"];
}

function buildPhaseMessage($userMessage, $state)
{
    $phaseHints = [
        1 => "Do NOT proceed to Phase 2 until you have output the json_branding code block.",
        2 => "Do NOT proceed to Phase 3 until you have output the json_questions block AND the user has explicitly answered all questions.",
        3 => "Do NOT proceed to Phase 4 until you have output the json_cv code block.",
        4 => "Do NOT proceed to Phase 5 until you have output the json_cover_letter code block.",
        5 => "You are in the final phase. Confirm all outputs are complete."
    ];
    $context = trim($_SESSION["pinnedContext"]);
    $contextBlock = "";
    if ($context !== "") {
        $contextBlock = "[KEY CONTEXT FROM EARLIER PHASES:\n" . $context . "]\n\n";
    }
    return
        "[SYSTEM PHASE CONTROL: You are currently in PHASE " . $state["current"] . ". " .
        $phaseHints[$state["current"]] .
        " Respond only within the scope of Phase " . $state["current"] . ".]\n\n" .
        $contextBlock .
        "USER: " . $userMessage;
}

function callGemini($contents, $systemInstruction, $apiKey, $model)
{
    $url = "https://generativelanguage.googleapis.com/v1beta/models/" . $model . ":generateContent?key=" . $apiKey;

    $payload = [
        "contents" => $contents,
        "systemInstruction" => [
            "parts" => [
                ["text" => $systemInstruction]
            ]
        ]
    ];
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ["Content-Type: application/json"],
        CURLOPT_POSTFIELDS => json_encode($payload)
    ]);
    $response = curl_exec($ch);
    curl_close($ch);
    return json_decode($response, true);
}


$userMessage = $_POST["message"] ?? "";

if (trim($userMessage) === "") {
    echo json_encode([
        "message" => "No parameters"
    ]);
    exit;
}

$phaseState = &$_SESSION["phaseState"];
$chatHistory = &$_SESSION["chatHistory"];

$enforcedMessage = buildPhaseMessage($userMessage, $phaseState);

$chatHistory[] = [
    "role" => "user",
    "parts" => [
        ["text" => $enforcedMessage]
    ]
];

$text = "";

if ($test_mode == 1) {
    $text = "(TEST MODE): " . callDummyGemini($chatHistory, $phaseState["current"]);
} else {
    $response = callGemini($chatHistory, $SYSTEM_INSTRUCTION, $API_KEY, $MODEL);
    if (isset($response["candidates"][0]["content"]["parts"][0]["text"])) {
        $text = $response["candidates"][0]["content"]["parts"][0]["text"];
    }
}

// Make sure no AI generated characters here
$text = humanize_ai_text_pro_v2($text);

$chatHistory[] = [
    "role" => "model",
    "parts" => [
        ["text" => $text]
    ]
];

$phaseState["current"] = detectPhaseAdvance($text, $phaseState);

if (
    strpos($text, "json_branding") !== false ||
    strpos($text, "json_questions") !== false ||
    strpos($text, "json_stage_motivation") !== false ||
    strpos($text, "json_cv") !== false ||
    strpos($text, "json_cover_letter") !== false
) {
    $_SESSION["pinnedContext"] .= "\n[Phase " . $phaseState["current"] . " key output captured]\n" .
        $text;
}

echo json_encode([
    "version" => $API_VERSION . ($test_mode == 1 ? " (TEST)" : ""),
    "phase" => [
        /*
        current: Phase;
        jdProvided: boolean;
        motivationAnswered: boolean;
        cvProvided: boolean;
        coverLetterDone: boolean;
        */
        "current" => $phaseState["current"],
        "jdProvided" => $phaseState["jdProvided"],
        "motivationAnswered" => $phaseState["motivationAnswered"],
        "cvProvided" => $phaseState["cvProvided"],
        "coverLetterDone" => $phaseState["coverLetterDone"],
    ],
    "debug" => $debug,
    "response" => $text
]);

if ($test_mode == 1 && $text === "RESET-TO-RE-TEST") {
    $_SESSION = [];
}
