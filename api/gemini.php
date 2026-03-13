<?php

session_start();

$API_KEY = getenv("GEMINI_API_KEY");
$MODEL = "gemini-3-flash-preview";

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

$MAX_HISTORY_MESSAGES = 20;
$MAX_MESSAGE_CHARS = 30000;

function detectPhaseAdvance($response, &$state) {

    switch ($state["current"]) {

        case 1:
            if (strpos($response, "json_branding") !== false) {
                $state["jdProvided"] = true;
                return 2;
            }
        break;

        case 2:
            if ($state["motivationAnswered"]) {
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

function buildPhaseMessage($userMessage, $state) {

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
        $contextBlock = "[KEY CONTEXT FROM EARLIER PHASES:\n".$context."]\n\n";
    }

    return
        "[SYSTEM PHASE CONTROL: You are currently in PHASE ".$state["current"].". ".
        $phaseHints[$state["current"]].
        " Respond only within the scope of Phase ".$state["current"].".]\n\n".
        $contextBlock.
        "USER: ".$userMessage;
}

function callGemini($contents, $systemInstruction, $apiKey, $model) {

    $url = "https://generativelanguage.googleapis.com/v1beta/models/".$model.":generateContent?key=".$apiKey;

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

$phaseState = &$_SESSION["phaseState"];
$chatHistory = &$_SESSION["chatHistory"];

$enforcedMessage = buildPhaseMessage($userMessage, $phaseState);

if (strlen($enforcedMessage) > $MAX_MESSAGE_CHARS) {
    $enforcedMessage = substr($enforcedMessage, 0, $MAX_MESSAGE_CHARS) .
        "... [Content truncated due to length]";
}

$chatHistory[] = [
    "role" => "user",
    "parts" => [
        ["text" => $enforcedMessage]
    ]
];

if (count($chatHistory) > $MAX_HISTORY_MESSAGES) {
    $chatHistory = array_slice($chatHistory, -$MAX_HISTORY_MESSAGES);
}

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
    strpos($text, "json_cv") !== false ||
    strpos($text, "json_cover_letter") !== false
) {

    $_SESSION["pinnedContext"] .= "\n[Phase ".$phaseState["current"]." key output captured]\n".
        substr($text, 0, 3000);
}

echo json_encode([
    "phase" => $phaseState["current"],
    "response" => $text
]);
