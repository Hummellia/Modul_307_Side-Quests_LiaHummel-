<?php

// Die SQLite-Datenbank liegt neben dieser PHP-Datei im Projektordner.
$pfad = __DIR__ . "/sidequests.db";

// Verbindung zur Datenbank herstellen.
$db = new PDO("sqlite:" . $pfad);

// Fehlermeldungen aktivieren.
$db->setAttribute(
    PDO::ATTR_ERRMODE,
    PDO::ERRMODE_EXCEPTION
);

// Fremdschlüssel aktivieren.
$db->exec("PRAGMA foreign_keys = ON");

// Tabellen beim ersten Start erstellen.
$tabelle = $db->query(
    "SELECT name FROM sqlite_master
     WHERE type = 'table' AND name = 'nutzer'"
)->fetch();

if (!$tabelle) {
    $sql = file_get_contents(__DIR__ . "/schema.sql");

    $db->beginTransaction();

    try {
        $db->exec($sql);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
}
