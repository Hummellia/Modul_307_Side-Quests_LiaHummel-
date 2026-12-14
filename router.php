<?php

// Der lokale PHP-Server soll nur die Webseite und ihren Endpunkt ausliefern.
$pfad = explode("?", $_SERVER["REQUEST_URI"], 2)[0];

if (in_array($pfad, ["/", "/index.html", "/style.css", "/script.js", "/speichern.php"], true)) {
    return false;
}

http_response_code(404);
