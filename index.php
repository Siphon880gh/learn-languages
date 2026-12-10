<?php
/**
 * Learn Languages — Cantonese, Mandarin and Spanish, alone or side by side.
 * One entry file, no router, no Composer. PHP 7.4 and 8.x.
 * From this folder: php -S localhost:8080   then open http://localhost:8080
 * The page shell is rendered here; assets/app.js draws each view from data/phrases.json in the browser.
 */

require __DIR__ . '/lib/guard.php';
lc_guard_request();

const LC_VIEWS = array('home', 'scenario', 'phrase', 'settings', 'credits', 'diary', 'review', 'quiz', 'tones', 'sounds');

function h($value)
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Cache-busting URL for a file next to index.php. */
function asset($file)
{
    $path = __DIR__ . '/' . $file;
    $v = is_file($path) ? (string) filemtime($path) : '0';
    return $file . '?v=' . $v;
}

function lc_param($name)
{
    if (!isset($_GET[$name]) || !is_string($_GET[$name])) {
        return '';
    }
    $v = trim($_GET[$name]);
    return preg_match('/^[a-z0-9.\-]{1,80}$/', $v) ? $v : '';
}

function lc_load_phrases()
{
    $raw = @file_get_contents(__DIR__ . '/data/phrases.json');
    $data = $raw === false ? null : json_decode($raw, true);
    return is_array($data) ? $data : array('scenarios' => array());
}

/** Title for the <title> tag and the noscript fallback. */
function lc_page_title($view, $id, array $data)
{
    $base = 'Learn Languages: Cantonese, Mandarin and Spanish, alone or side by side';
    foreach ($data['scenarios'] as $sc) {
        if ($view === 'scenario' && $sc['id'] === $id) {
            return $sc['title'] . ' · ' . $base;
        }
        if ($view === 'phrase') {
            foreach ($sc['topics'] as $t) {
                foreach ($t['phrases'] as $p) {
                    if ($p['id'] === $id) {
                        return $p['en'] . ' · ' . $sc['title'] . ' · Learn Languages';
                    }
                }
            }
        }
    }
    $names = array('settings' => 'Romanization and script', 'credits' => 'Data credits', 'diary' => 'Diary', 'review' => 'Review', 'quiz' => 'Quick check', 'tones' => 'Tones', 'sounds' => 'Spanish sounds');
    return isset($names[$view]) ? $names[$view] . ' · ' . $base : $base;
}

/** Conversations grouped under each scenario, for the nav dropdown. */
function lc_conversation_menu(array $data)
{
    $talk = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16.2 4 19.5l3.1-1.2A8 8 0 1 0 5 16.2z"/></svg>';
    $html = '';
    if (empty($data['scenarios']) || !is_array($data['scenarios'])) {
        return '';
    }
    foreach ($data['scenarios'] as $sc) {
        if (empty($sc['id']) || empty($sc['title']) || empty($sc['topics']) || !is_array($sc['topics'])) {
            continue;
        }
        $links = '';
        foreach ($sc['topics'] as $t) {
            if (empty($t['dialogues']) || !is_array($t['dialogues'])) {
                continue;
            }
            foreach ($t['dialogues'] as $d) {
                if (empty($d['id']) || empty($d['title'])) {
                    continue;
                }
                $href = 'index.php?view=scenario&id=' . rawurlencode($sc['id']) . '#dl-' . $d['id'];
                $links .= '<a href="' . h($href) . '" title="' . h($d['title']) . '"><span class="nav-talk" aria-hidden="true">' . $talk . '</span><span class="nav-item-label"' . (!empty($d['title_es']) ? ' data-title="' . h($d['title']) . '" data-title-es="' . h($d['title_es']) . '"' : '') . '>' . h($d['title']) . '</span></a>';
            }
        }
        if ($links === '') {
            continue;
        }
        $scHref = 'index.php?view=scenario&id=' . rawurlencode($sc['id']);
        $html .= '<div class="nav-group"><a class="nav-group-name" href="' . h($scHref) . '">' . h($sc['title']) . '</a>' . $links . '</div>';
    }
    return $html;
}

$view = lc_param('view');
if (!in_array($view, LC_VIEWS, true)) {
    $view = 'home';
}
$id = lc_param('id');
$data = lc_load_phrases();
$title = lc_page_title($view, $id, $data);
$count = 0;
foreach ($data['scenarios'] as $sc) {
    foreach ($sc['topics'] as $t) {
        $count += count($t['phrases']);
    }
}

header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?php echo h($title); ?></title>
<meta name="description" content="Learn Languages: study Cantonese, Mandarin and Spanish alone or side by side for family gatherings, travel, hospital care and customer service, with Jyutping, Pinyin and more for Chinese and stress and IPA for Spanish.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23b03a2e'/%3E%3Cpath d='M15 46 12 54l9-4a21 21 0 1 0-6-4z' fill='none' stroke='white' stroke-width='4.5' stroke-linejoin='round'/%3E%3Cpath d='M24 28h16M24 36h10' stroke='white' stroke-width='4.5' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="<?php echo h(asset('assets/app.css')); ?>">
</head>
<body>
<a class="skip" href="#app">Skip to content</a>
<header class="top">
  <div class="top-in">
    <a class="brand" href="index.php" aria-label="Learn Languages home"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 17.5 3.8 21l3.6-1.5A9 9 0 1 0 5 17.5z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg></span><span class="brand-text">Learn Languages<small data-brand-langs>粵 · 普</small></span></a>
    <div class="study-switch" data-study-switch></div>
    <nav class="nav" aria-label="Main">
      <div class="nav-drop">
        <a href="index.php"<?php echo $view === 'home' ? ' aria-current="page"' : ''; ?>>Scenarios</a>
        <button type="button" class="nav-caret" aria-expanded="false" aria-controls="scenario-menu" aria-label="Conversations"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>
        <div id="scenario-menu" class="nav-menu" hidden>
          <p class="sr" id="scenario-menu-label">Conversations</p>
          <div role="region" aria-labelledby="scenario-menu-label"><?php echo lc_conversation_menu($data); ?></div>
        </div>
      </div>
      <a href="index.php?view=tones"<?php echo $view === 'tones' ? ' aria-current="page"' : ''; ?>>Tones</a>
      <a href="index.php?view=diary"<?php echo $view === 'diary' ? ' aria-current="page"' : ''; ?>>Diary</a>
      <a href="index.php?view=settings"<?php echo $view === 'settings' ? ' aria-current="page"' : ''; ?>><span class="long">Romanization</span><span class="short">Systems</span></a>
      <a href="index.php?view=credits"<?php echo $view === 'credits' ? ' aria-current="page"' : ''; ?>>Credits</a>
    </nav>
  </div>
</header>
<main id="app" class="app" tabindex="-1" data-view="<?php echo h($view); ?>" data-id="<?php echo h($id); ?>"
  data-phrases="<?php echo h(asset('data/phrases.json')); ?>" data-chars="<?php echo h(asset('data/chars.json')); ?>">
  <noscript>
    <h1>Learn Languages</h1>
    <p>This app needs JavaScript to draw the phrases, romanizations and audio. It has <?php echo (int) $count; ?> phrases across family, travel, hospital and customer service.</p>
  </noscript>
  <p class="loading" data-loading>Loading phrases…</p>
</main>
<footer class="foot">
  <p>By Weng (Weng Fei Fung). Progress, settings and saved ChatGPT chats stay in this browser. <span data-zh-only>Dictionary data: CC-CEDICT (CC BY-SA 4.0), to-jyutping, pinyin-pro. </span><a href="index.php?view=credits">Credits and licenses</a>.</p>
</footer>
<div id="sheet-root"></div>
<script src="<?php echo h(asset('assets/storage-migrate.js')); ?>"></script>
<script src="<?php echo h(asset('assets/languages.js')); ?>"></script>
<script src="<?php echo h(asset('assets/spanish.js')); ?>"></script>
<script src="<?php echo h(asset('assets/romanize.js')); ?>"></script>
<script src="<?php echo h(asset('assets/chatgpt.js')); ?>"></script>
<script src="<?php echo h(asset('assets/quiz.js')); ?>"></script>
<script src="<?php echo h(asset('assets/systems-data.js')); ?>"></script>
<script src="<?php echo h(asset('assets/systems.js')); ?>"></script>
<script src="<?php echo h(asset('assets/systems-ui.js')); ?>"></script>
<script src="<?php echo h(asset('assets/retention-core.js')); ?>"></script>
<script src="<?php echo h(asset('assets/learn-languages-retention.js')); ?>"></script>
<script src="<?php echo h(asset('assets/app.js')); ?>"></script>
</body>
</html>
