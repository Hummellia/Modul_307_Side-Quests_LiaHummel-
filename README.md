# Modul_307_Side-Quests_LiaHummel

## Lokal starten

Im Projektordner `php -S localhost:8000 router.php` ausführen und
[localhost:8000](http://localhost:8000/) öffnen.

Beim ersten Zugriff auf `speichern.php` wird `sidequests.db` neben `database.php`
angelegt, falls die Datei fehlt. Der Router verhindert, dass der lokale PHP-Server
die Datenbank zum Download anbietet. Bei anderen Webservern den Zugriff auf
`sidequests.db` und ihre Begleitdateien (`sidequests.db-*`) ebenfalls sperren.

