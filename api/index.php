<?php
session_start();

$allowed_origins = [
    "http://localhost:3014",
    "https://cvtailor.adcrew.us"
];

// Get the Origin of the request
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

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

$API_KEY = "GEMINI_API_KEY";
$MODEL = "gemini-3-flash-preview";
$API_VERSION = "API_VERSION"; //ENV variable

if (isset($_POST['reset']) && $_POST['reset'] == 1) {
    // Fully clear PHP session
    $_SESSION = [];

    // Destroy session cookie
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params["path"],
            $params["domain"],
            $params["secure"],
            $params["httponly"]
        );
    }

    // Destroy the session itself
    session_destroy();

    // Start a fresh new session
    session_start();

    // Initialize empty session variables
    $_SESSION["phaseState"] = [
        "current" => 1,
        "jdProvided" => false,
        "motivationAnswered" => false,
        "cvProvided" => false,
        "coverLetterDone" => false
    ];
    $_SESSION["chatHistory"] = [];      // EMPTY chatHistory
    $_SESSION["pinnedContext"] = "";    // EMPTY pinnedContext

    echo json_encode([
        "version" => $API_VERSION,
        "phase" => $_SESSION["phaseState"]["current"],
        "response" => "✅ Session and Gemini context have been fully reset."
    ]);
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
    switch ($state["current"]) {
        case 1:
            if (strpos($response, "json_branding") !== false) {
                $state["jdProvided"] = true;
                return 2;
            }
            break;
        case 2:
            if (strpos($response, "json_stage_motivation") !== false) {
                $state["motivationAnswered"] = true;
                return 3;
            }
            break;
        case 3:
            if (strpos($response, "json_cv") !== false) {
                $state["cvProvided"] = true;
                return 4;
            }
            break;
        case 4:
            if (strpos($response, "json_cover_letter") !== false) {
                $state["coverLetterDone"] = true;
                return 5;
            }
            break;
    }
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

$response = callGemini($chatHistory, $SYSTEM_INSTRUCTION, $API_KEY, $MODEL);

$text = "";

if (isset($response["candidates"][0]["content"]["parts"][0]["text"])) {
    $text = $response["candidates"][0]["content"]["parts"][0]["text"];
}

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
    "version" => $API_VERSION,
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
    //"history" => $chatHistory,
    "response" => $text
]);
