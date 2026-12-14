<?php

// Antworten werden im JSON-Format gesendet.
header("Content-Type: application/json; charset=utf-8");

try {

    // Datenbankverbindung laden.
    require __DIR__ . "/database.php";


    // 1. NUTZER UND RANKING LADEN

    if ($_SERVER["REQUEST_METHOD"] === "GET") {

        $abfrage = $db->query("
            SELECT
                n.nickname,
                n.xp,
                COUNT(nq.id) AS completed
            FROM nutzer n
            LEFT JOIN nutzer_quests nq
                ON n.id = nq.nutzer_id
                AND nq.status = 'abgeschlossen'
            GROUP BY n.id
            ORDER BY n.xp DESC
        ");

        echo json_encode(
            $abfrage->fetchAll(PDO::FETCH_ASSOC)
        );

        exit;
    }


    // 2. DATEN VON JAVASCRIPT EMPFANGEN

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        http_response_code(405);
        echo json_encode(["fehler" => "Methode nicht erlaubt."]);
        exit;
    }

    $daten = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($daten)) {
        throw new InvalidArgumentException("Ungültige Daten.");
    }

    $aktion = $daten["aktion"] ?? "";


    // 3. FORMULAR SPEICHERN

    if ($aktion === "formular") {

        $nickname = trim($daten["nickname"] ?? "");
        $ort = $daten["ort"] ?? "";
        $budget = $daten["budget"] ?? -1;
        $zeit = $daten["zeit"] ?? 0;
        $mut = $daten["mut"] ?? 0;
        $begleitung = $daten["begleitung"] ?? "";
        $freunde = $daten["freunde"] ?? 0;
        $stimmung = $daten["stimmung"] ?? "";
        $aktivitaet = $daten["aktivitaet"] ?? "";
        $quest = trim($daten["quest"] ?? "");

        // Eingaben auf dem Server überprüfen.
        if (
            $nickname === "" ||
            strlen($nickname) > 96 ||
            !in_array($ort, ["home", "park", "city"], true) ||
            !is_numeric($budget) ||
            $budget < 0 ||
            $budget > 1000 ||
            !in_array($zeit, [15, 30, 60, 120], true) ||
            !in_array($mut, [1, 2, 3, 4], true) ||
            !in_array($begleitung, ["solo", "friends"], true) ||
            !is_int($freunde) ||
            $freunde < 0 ||
            $freunde > 30 ||
            ($begleitung === "friends" && $freunde < 1) ||
            ($begleitung === "solo" && $freunde !== 0) ||
            !in_array($stimmung, ["calm", "curious", "energy"], true) ||
            !in_array($aktivitaet, ["creative", "active", "social", "relax"], true) ||
            $quest === "" ||
            strlen($quest) > 1000
        ) {
            throw new InvalidArgumentException("Formular ungültig.");
        }

        // XP auf dem Server berechnen.
        $xp = 10 + $mut * 10 + floor($zeit / 15) * 5;

        $db->beginTransaction();

        // Nutzer erstellen, falls er noch nicht existiert.
        $sql = $db->prepare("
            INSERT OR IGNORE INTO nutzer (nickname)
            VALUES (?)
        ");

        $sql->execute([$nickname]);

        // ID des Nutzers suchen.
        $sql = $db->prepare("
            SELECT id FROM nutzer
            WHERE nickname = ?
        ");

        $sql->execute([$nickname]);

        $nutzerId = $sql->fetchColumn();

        // Formularantworten speichern.
        $sql = $db->prepare("
            INSERT INTO formulare (
                nutzer_id,
                ort,
                budget_chf,
                zeit_minuten,
                mut_level,
                begleitung,
                anzahl_freunde,
                stimmung
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");

        $sql->execute([
            $nutzerId,
            $ort,
            $budget,
            $zeit,
            $mut,
            $begleitung,
            $freunde,
            $stimmung
        ]);

        $formularId = $db->lastInsertId();

        // ID der Aktivität suchen.
        $sql = $db->prepare("
            SELECT id FROM aktivitaeten
            WHERE name = ?
        ");

        $sql->execute([$aktivitaet]);

        $aktivitaetId = $sql->fetchColumn();

        // Formular mit Aktivität verbinden.
        $sql = $db->prepare("
            INSERT INTO formular_aktivitaeten
            (formular_id, aktivitaet_id)
            VALUES (?, ?)
        ");

        $sql->execute([
            $formularId,
            $aktivitaetId
        ]);

        // Quest speichern.
        $sql = $db->prepare("
            INSERT INTO quests (
                titel,
                beschreibung,
                aktivitaet_id,
                ort,
                dauer_minuten,
                kosten_chf,
                mut_level,
                xp_belohnung
            )
            VALUES (?, ?, ?, ?, ?, 0, ?, ?)
        ");

        $sql->execute([
            $quest,
            $quest,
            $aktivitaetId,
            $ort,
            $zeit,
            $mut,
            $xp
        ]);

        $questId = $db->lastInsertId();

        // Quest dem Nutzer zuordnen.
        $sql = $db->prepare("
            INSERT INTO nutzer_quests (
                nutzer_id,
                quest_id,
                status
            )
            VALUES (?, ?, 'offen')
        ");

        $sql->execute([
            $nutzerId,
            $questId
        ]);

        $nutzerQuestId = $db->lastInsertId();

        $db->commit();

        echo json_encode([
            "erfolg" => true,
            "nutzerQuestId" => $nutzerQuestId,
            "xp" => $xp
        ]);

        exit;
    }


    // 4. QUEST ABSCHLIESSEN

    if ($aktion === "abschliessen") {

        $id = filter_var(
            $daten["nutzerQuestId"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$id || $id < 1) {
            throw new InvalidArgumentException("Ungültige Quest-ID.");
        }

        $db->beginTransaction();

        // Quest nur abschliessen, wenn sie noch offen ist.
        $sql = $db->prepare("
            UPDATE nutzer_quests
            SET status = 'abgeschlossen'
            WHERE id = ? AND status = 'offen'
        ");

        $sql->execute([$id]);

        // Verhindert eine doppelte XP-Belohnung.
        if ($sql->rowCount() !== 1) {
            throw new InvalidArgumentException(
                "Quest wurde bereits abgeschlossen oder existiert nicht."
            );
        }

        // Nutzer und XP-Belohnung aus der Datenbank holen.
        $sql = $db->prepare("
            SELECT nq.nutzer_id, q.xp_belohnung
            FROM nutzer_quests nq
            JOIN quests q ON nq.quest_id = q.id
            WHERE nq.id = ?
        ");

        $sql->execute([$id]);

        $quest = $sql->fetch(PDO::FETCH_ASSOC);

        // XP zum Nutzer hinzufügen.
        $sql = $db->prepare("
            UPDATE nutzer
            SET xp = xp + ?
            WHERE id = ?
        ");

        $sql->execute([
            $quest["xp_belohnung"],
            $quest["nutzer_id"]
        ]);

        $db->commit();

        echo json_encode([
            "erfolg" => true
        ]);

        exit;
    }

    throw new InvalidArgumentException("Unbekannte Aktion.");

} catch (Throwable $e) {

    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }

    if ($e instanceof InvalidArgumentException) {
        http_response_code(400);
        $meldung = $e->getMessage();
    } else {
        http_response_code(500);
        error_log($e->getMessage());
        $meldung = "Fehler bei der Datenbank.";
    }

    echo json_encode([
        "erfolg" => false,
        "fehler" => $meldung
    ]);
}