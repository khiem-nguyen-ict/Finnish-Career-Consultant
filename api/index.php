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
$message = "";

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

$reset = isset($_POST['reset']) && $_POST['reset'] == 1;

if ($reset) {
    // Fully clear PHP session
    $_SESSION = [];
    $message = "Reset mode";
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

$userMessage = $_POST["message"] ?? "";

if (trim($userMessage) === "" && !$reset) {
    echo json_encode([
        "message" => "No parameters"
    ]);
} else {
    $phaseState = &$_SESSION["phaseState"];
    $chatHistory = &$_SESSION["chatHistory"];

    $chatHistory[] = [
        "role" => "user",
        "parts" => [
            ["text" => buildPhaseMessage($userMessage, $phaseState)]
        ]
    ];

    $text = "";

    if ($test_mode == 1) {
        $text = "(TEST MODE): " . callDummyGemini($chatHistory, $phaseState["current"]);
    } else {
        $text = callGemini($chatHistory, $SYSTEM_INSTRUCTION, $API_KEY, $MODEL);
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
    "message" => $message,
    "response" => $text
]);

if ($test_mode == 1 && $text === "RESET-TO-RE-TEST") {
    $_SESSION = [];
}
