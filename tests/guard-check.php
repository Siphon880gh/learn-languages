<?php
// Unit cases for lib/guard.php. Run by tests/guard.test.js with each PHP binary it finds (7.4 and 8.x).
require __DIR__ . '/../lib/guard.php';
$cases = array(
    'plain_get' => lc_request_violation(array('REQUEST_METHOD' => 'GET'), array()),
    'head' => lc_request_violation(array('REQUEST_METHOD' => 'HEAD'), array()),
    'files' => lc_request_violation(array('REQUEST_METHOD' => 'POST', 'CONTENT_LENGTH' => '300'), array('f' => array('name' => 'x.php', 'tmp_name' => ''))),
    'big_body' => lc_request_violation(array('REQUEST_METHOD' => 'POST', 'CONTENT_LENGTH' => '70000'), array()),
    'big_get' => lc_request_violation(array('REQUEST_METHOD' => 'GET', 'CONTENT_LENGTH' => '999999'), array()),
    'multipart' => lc_request_violation(array('REQUEST_METHOD' => 'POST', 'CONTENT_LENGTH' => '10', 'CONTENT_TYPE' => 'multipart/form-data; boundary=x'), array()),
    'small_post' => lc_request_violation(array('REQUEST_METHOD' => 'POST', 'CONTENT_LENGTH' => '10'), array()),
    'put' => lc_request_violation(array('REQUEST_METHOD' => 'PUT'), array()),
);
echo json_encode(array('php' => PHP_VERSION, 'cases' => $cases));
