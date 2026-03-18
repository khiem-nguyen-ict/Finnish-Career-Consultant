<?php
function humanize_ai_text_pro_v2(string $text): string
{
    if (!$text) return "";
    // 1. Unicode normalization
    if (class_exists('Normalizer')) {
        $text = Normalizer::normalize($text, Normalizer::FORM_KC);
    }

    // 2. Clean zero-width / invisible / direction markers
    $text = preg_replace('/[\x{200B}-\x{200D}\x{FEFF}\x{200E}\x{200F}\x{202A}-\x{202E}]/u', '', $text);

    // 3. Clean quotes, dash, ellipsis, bullets
    $text = strtr($text, [
        "“" => '"',
        "”" => '"',
        "‘" => "'",
        "’" => "'",
        "…" => "...",
        "–" => "-",
        "—" => "-",
        "―" => "-",
        "−" => "-",
        "•" => "-",
        "◦" => "-",
        "▪" => "-",
        "●" => "-"
    ]);

    // 4. AI → Human phrase map (extendable)
    $map = [
        // Openers
        "in today's fast-paced world" => "today",
        "in today's digital age" => "today",
        "in this article, we will explore" => "this article explains",
        "it is important to note that" => "note that",
        "it is worth mentioning that" => "also",
        "as we can see" => "clearly",
        "needless to say" => "",
        "it is essential to understand that" => "remember that",
        "it is essential to remember" => "remember",
        "it's important to consider" => "consider",
        "it's worth noting" => "note that",
        "this highlights the importance of" => "this shows",
        "this ensures that" => "this makes sure",
        "this can help improve" => "this can improve",
        "by doing so" => "this way",

        // Filler / verbose
        "plays a crucial role" => "is important",
        "plays a vital role" => "is important",
        "a wide range of" => "many",
        "various" => "many",
        "numerous" => "many",
        "significantly" => "greatly",
        "greatly enhances" => "improves",
        "cutting-edge" => "advanced",
        "state-of-the-art" => "advanced",
        "robust solution" => "reliable solution",
        "seamless experience" => "smooth experience",
        "leverage" => "use",
        "unlock the potential" => "enable",
        "additionally" => "also",
        "furthermore" => "also",
        "moreover" => "also",
        "however" => "but",
        "therefore" => "so",
        "thus" => "so",
        "ultimately" => "in the end",

        // Passive voice → active
        "it is recommended to" => "recommend",
        "it is advised to" => "advise",
        "it is suggested to" => "suggest",
        "it is often the case that" => "often",
        "one can" => "you can",

        // Numbered bullets
        "firstly" => "first",
        "secondly" => "next",
        "thirdly" => "then",
        "finally" => "finally",

        // Marketing AI phrases
        "robust and reliable" => "reliable",
        "cutting edge" => "advanced",
        "highly effective" => "effective",
        "best practices" => "good practices"
    ];

    // 5. Replace phrases with case preservation
    foreach ($map as $ai => $human) {
        $pattern = '/\b' . preg_quote($ai, '/') . '\b/i';
        $text = preg_replace_callback($pattern, function ($matches) use ($human) {
            $orig = $matches[0];
            if ($human === '') return '';
            if (mb_strtoupper($orig, 'UTF-8') === $orig) return mb_strtoupper($human, 'UTF-8');
            if (ucfirst(mb_strtolower($orig, 'UTF-8')) === $orig) return ucfirst($human);
            return $human;
        }, $text);
    }

    // 7. Remove repeated filler words
    $text = preg_replace('/\b(also|note that|remember|this way|often)\b(?:\s+\1)+/i', '$1', $text);

    // 8. Rewrite AI passive voice in sentences
    $text = preg_replace_callback('/\b(is|was|were|are) (\w+ed)\b/i', function ($m) {
        return $m[2]; // e.g., "is recommended" → "recommend"
    }, $text);


    return  trim($text);

    // // 6. Break long sentences into shorter ones
    // $text = preg_replace_callback('/([^.!?]{100,})([.!?])/u', function($m) {
    //     $sentence = trim($m[1]);
    //     $parts = preg_split('/, |; | and | but /i', $sentence);
    //     $parts = array_map('trim', $parts);
    //     return implode('. ', $parts) . $m[2];
    // }, $text);




    // // 9. Normalize spacing and paragraphs
    // $text = preg_replace('/[ \t]+/', ' ', $text);
    // $text = preg_replace('/\s*\n\s*/', "\n", $text);
    // $text = preg_replace('/\n{2,}/', "\n\n", $text);

    // return trim($text);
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
        default:
            return 5;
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
    $curl_response = curl_exec($ch);
    $response = json_decode($curl_response, true);

    if (isset($response["candidates"][0]["content"]["parts"][0]["text"])) {
        return $response["candidates"][0]["content"]["parts"][0]["text"];
    }
    return "";
}
