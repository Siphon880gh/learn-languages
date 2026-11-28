<?php
/**
 * Request guard. This app never accepts uploads or form posts, so any request that carries files,
 * a large body, or a non-GET/HEAD method is refused before anything else runs. This blunts
 * "upload a PHP file, then execute it" attacks even on hosts where .user.ini / .htaccess are ignored.
 * PHP 7.4+ compatible (no PHP 8-only syntax).
 */

const LC_MAX_BODY_BYTES = 65536; // 64 KB; GET requests have no body at all.

/**
 * Decide whether a request must be refused.
 * @param array $server  $_SERVER-like array
 * @param array $files   $_FILES-like array
 * @return int 0 when the request is fine, otherwise the HTTP status to send (413 or 405).
 */
function lc_request_violation(array $server, array $files)
{
    if (!empty($files)) {
        return 413;
    }
    $length = isset($server['CONTENT_LENGTH']) ? (int) $server['CONTENT_LENGTH'] : 0;
    if ($length > LC_MAX_BODY_BYTES) {
        return 413;
    }
    $type = isset($server['CONTENT_TYPE']) ? strtolower((string) $server['CONTENT_TYPE']) : '';
    if (strpos($type, 'multipart/form-data') !== false) {
        return 413;
    }
    $method = isset($server['REQUEST_METHOD']) ? strtoupper((string) $server['REQUEST_METHOD']) : 'GET';
    if ($method !== 'GET' && $method !== 'HEAD') {
        return 405;
    }
    return 0;
}

/** Remove any temp files PHP may already have written for this request. */
function lc_discard_uploads(array $files)
{
    foreach ($files as $f) {
        if (!is_array($f) || !isset($f['tmp_name'])) {
            continue;
        }
        $names = is_array($f['tmp_name']) ? $f['tmp_name'] : array($f['tmp_name']);
        array_walk_recursive($names, function ($tmp) {
            if (is_string($tmp) && $tmp !== '' && is_file($tmp)) {
                @unlink($tmp);
            }
        });
    }
}

/** Apply the guard to the current request; sends the status and exits when refused. */
function lc_guard_request()
{
    $status = lc_request_violation($_SERVER, $_FILES);
    if ($status === 0) {
        return;
    }
    lc_discard_uploads($_FILES);
    $text = $status === 413 ? 'Payload Too Large' : 'Method Not Allowed';
    if (!headers_sent()) {
        header('HTTP/1.1 ' . $status . ' ' . $text, true, $status);
        header('Content-Type: text/plain; charset=utf-8');
        header('Connection: close');
        if ($status === 405) {
            header('Allow: GET, HEAD');
        }
    }
    echo $status . ' ' . $text . "\n";
    exit;
}
