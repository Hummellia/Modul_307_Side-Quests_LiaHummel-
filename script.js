"use strict";

// HTML-Elemente anhand ihrer ID finden.
const $ = id => document.getElementById(id);

// Hier werden die geladenen Nutzerprofile zwischengespeichert.
let profiles = Object.create(null);


// ========================================
// 1. DATEN AN PHP SENDEN
// ========================================

async function datenSenden(daten) {

    const antwort = await fetch("speichern.php", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(daten)
    });

    const ergebnis = await antwort.json();

    if (!antwort.ok || !ergebnis.erfolg) {
        throw new Error(
            ergebnis.fehler || "Speichern fehlgeschlagen."
        );
    }

    return ergebnis;
}


// ========================================
// 2. DATEN AUS DER DATENBANK LADEN
// ========================================

async function laden() {

    try {

        const antwort = await fetch("speichern.php", {
            cache: "no-store"
        });

        if (!antwort.ok) {
            throw new Error("Daten konnten nicht geladen werden.");
        }

        const daten = await antwort.json();

        profiles = Object.create(null);

        for (const nutzer of daten) {

            profiles[nutzer.nickname] = {
                xp: Number(nutzer.xp),
                completed: Number(nutzer.completed)
            };
        }

        $("storageNotice").textContent = "";

        render();

    } catch (fehler) {

        $("storageNotice").textContent =
            "Die Verbindung zur Datenbank ist fehlgeschlagen.";

        console.error(fehler);
    }
}


// ========================================
// 3. FORTSCHRITT ANZEIGEN
// ========================================

function render() {

    // Nickname aus dem Formular lesen.
    const name = $("nickname").value.trim();

    // Nutzerprofil laden.
    const p = profiles[name] || {
        xp: 0,
        completed: 0
    };

    // Name und Fortschritt anzeigen.
    $("playerName").textContent =
        name || "Bereit für deine erste Quest?";

    $("xp").textContent = p.xp;

    $("completed").textContent = p.completed;

    // Stufe berechnen.
    const level = 1 + Math.floor(p.xp / 100);

    let titel = "Entdecker";

    if (level >= 6) {

        titel = "Quest-Legende";

    } else if (level >= 3) {

        titel = "Abenteurer";
    }

    $("rank").textContent =
        titel + " · Stufe " + level;

    // Fehlende XP bis zur nächsten Stufe anzeigen.
    $("nextLevel").textContent =
        (100 - p.xp % 100) +
        " XP bis zur nächsten Stufe.";


    // ========================================
    // 4. RANKING ANZEIGEN
    // ========================================

    // Alte Einträge entfernen.
    $("ranking").replaceChildren();

    // Nutzer nach ihren XP sortieren.
    const entries = Object.entries(profiles).sort(
        (a, b) =>
            b[1].xp - a[1].xp ||
            b[1].completed - a[1].completed
    );

    // Für jeden Nutzer einen Eintrag erstellen.
    for (const [nickname, stats] of entries) {

        const li = document.createElement("li");

        const score = document.createElement("span");

        li.textContent = nickname + " ";

        score.textContent = stats.xp + " XP";

        li.append(score);

        $("ranking").append(li);
    }

    // Hinweis anzeigen, wenn noch keine Nutzer vorhanden sind.
    if (entries.length === 0) {

        const li = document.createElement("li");

        li.textContent =
            "Die erste Quest wartet auf dich.";

        $("ranking").append(li);
    }
}


// ========================================
// 5. FREUNDE-FELD ANZEIGEN
// ========================================

function freundeAnzeigen() {

    const group =
        document.querySelector(
            '[name="company"]:checked'
        ).value === "friends";

    // Feld anzeigen oder verstecken.
    $("friendsField").hidden = !group;

    // Bei Freunden wird das Feld zum Pflichtfeld.
    $("friends").required = group;

    $("friends").disabled = !group;
}

// Auf Änderungen der Begleitung reagieren.
document.querySelectorAll('[name="company"]').forEach(radio => {

    radio.addEventListener("change", freundeAnzeigen);
});

// Freunde-Feld beim Start richtig einstellen.
freundeAnzeigen();

// Fortschritt bei einer Namensänderung aktualisieren.
$("nickname").addEventListener("input", render);


// ========================================
// 6. SIDE-QUEST-IDEEN
// ========================================

const ideas = {

    // Quests für zu Hause.
    home: {

        creative: [
            "Gestalte eine Postkarte aus Papier oder mit einem digitalen Werkzeug.",
            "Erfinde eine kurze Geschichte über einen Gegenstand in deinem Zimmer."
        ],

        active: [
            "Bewege dich zu deinen Lieblingssongs in deinem eigenen Tempo.",
            "Erfinde eine kleine Tanzfolge mit drei Bewegungen."
        ],

        social: [
            "Schreibe einer bekannten Person eine freundliche Nachricht.",
            "Überlege dir drei neue Fragen und rufe jemanden an, der Zeit zum Reden hat."
        ],

        relax: [
            "Mach eine Bildschirmpause und höre bewusst auf die Geräusche um dich herum.",
            "Suche dir einen gemütlichen Platz und lies ein paar Seiten."
        ]
    },

    // Quests für die Natur.
    park: {

        creative: [
            "Zeichne eine Pflanze oder eine Landschaft, die du vor Ort siehst.",
            "Suche fünf verschiedene Farben in der Natur und halte sie als Skizze fest."
        ],

        active: [
            "Erkunde einen gut zugänglichen Weg in deinem eigenen Tempo.",
            "Mache einen Spaziergang und entdecke drei interessante Details."
        ],

        social: [
            "Rufe eine bekannte Person an und erzähle von deiner Umgebung.",
            "Sammle auf einem Spaziergang Ideen für einen gemeinsamen Ausflug."
        ],

        relax: [
            "Setze dich auf eine Bank und beobachte die Umgebung bewusst.",
            "Lausche den Geräuschen und finde fünf verschiedene Klangquellen."
        ]
    },

    // Quests für die Stadt.
    city: {

        creative: [
            "Skizziere ein interessantes Gebäude von einem öffentlichen Platz aus.",
            "Erfinde eine kurze Geschichte zu einem Schaufenster."
        ],

        active: [
            "Erkunde eine öffentliche Strasse, die du noch nicht gut kennst.",
            "Mache einen Spaziergang und suche drei besondere Fassaden."
        ],

        social: [
            "Schreibe einer bekannten Person und plane einen gemeinsamen Stadtspaziergang.",
            "Teile einen schönen Ort mit einer bekannten Person und frage nach ihrem Lieblingsort."
        ],

        relax: [
            "Suche einen ruhigen öffentlichen Sitzplatz und mache eine Bildschirmpause.",
            "Beobachte an einem öffentlichen Platz die Farben und Formen der Gebäude."
        ]
    }
};


// ========================================
// 7. FORMULAR VERARBEITEN
// ========================================

$("questForm").addEventListener("submit", async event => {

    // Verhindert das Neuladen der Webseite.
    event.preventDefault();

    // Überprüft die Eingaben.
    if (!$("questForm").reportValidity()) return;

    // Formulardaten auslesen.
    const name = $("nickname").value.trim();

    if (!name) return;

    const time = Number($("time").value);

    const budget = Number($("budget").value);

    const place = $("place").value;

    const type = $("type").value;

    const mood = $("mood").value;

    const level = Number(
        document.querySelector(
            '[name="courage"]:checked'
        ).value
    );

    const company = document.querySelector(
        '[name="company"]:checked'
    ).value;

    const friends = company === "friends"
        ? Number($("friends").value)
        : 0;


    // ========================================
    // 8. QUEST AUSWÄHLEN
    // ========================================

    // Ideen passend zum Ort und zur Aktivität auswählen.
    const pool = ideas[place][type];

    // Zufällige Quest auswählen.
    const idea = pool[
        Math.floor(Math.random() * pool.length)
    ];

    // Formularbutton während des Speicherns deaktivieren.
    const submitButton = $("questForm")
        .querySelector('[type="submit"]');

    submitButton.disabled = true;

    $("result").hidden = true;


    // ========================================
    // 9. FORMULAR IN DER DATENBANK SPEICHERN
    // ========================================

    try {

        // Alle Formulardaten an speichern.php senden.
        const ergebnis = await datenSenden({

            aktion: "formular",

            nickname: name,

            ort: place,

            budget: budget,

            zeit: time,

            mut: level,

            begleitung: company,

            freunde: friends,

            stimmung: mood,

            aktivitaet: type,

            quest: idea
        });

        // Quest-ID aus der Datenbank übernehmen.
        const nutzerQuestId = ergebnis.nutzerQuestId;

        // Die XP werden von PHP berechnet.
        const xp = ergebnis.xp;


        // ========================================
        // 10. ERGEBNIS ANZEIGEN
        // ========================================

        const result = $("result");

        result.replaceChildren();

        // XP-Belohnung anzeigen.
        const tag = document.createElement("div");

        tag.className = "badge";

        tag.textContent =
            "Deine nächste Side Quest · " + xp + " XP";


        // Quest als Überschrift anzeigen.
        const heading = document.createElement("h2");

        heading.textContent = idea;


        // Zeit und Budget anzeigen.
        const detail = document.createElement("p");

        detail.textContent =
            "Plane " + time +
            " Minuten ein. Diese Quest ist kostenlos " +
            "und passt damit zu deinem Budget von " +
            budget + " CHF.";


        // Zusätzlicher Hinweis zum Mut-Level.
        const challenge = document.createElement("p");

        challenge.textContent = [

            "Starte ohne Leistungsdruck und probiere es einfach aus.",

            "Füge eine eigene kleine Idee hinzu.",

            "Setze dir ein persönliches Ziel und beschreibe danach, was neu für dich war.",

            "Entwickle eine eigene Variante und präsentiere dein Ergebnis einer vertrauten Person, wenn sie Zeit hat."

        ][level - 1];


        // Hinweis zur Begleitung.
        const begleitung = document.createElement("p");

        begleitung.textContent = company === "friends"

            ? "Gemeinsam mit " + friends +
              " Freunden: Jede Person bringt eine Idee ein."

            : "Diese Quest kannst du allein angehen.";


        // Hinweis zur Stimmung.
        const stimmung = document.createElement("p");

        stimmung.textContent = {

            calm: "Lass dir Zeit und mache bei Bedarf eine Pause.",

            curious: "Achte besonders auf ein Detail, das du bisher übersehen hast.",

            energy: "Teile deine Zeit in drei kleine Etappen auf und starte mit der ersten."

        }[mood];


        // ========================================
        // 11. QUEST ABSCHLIESSEN
        // ========================================

        const button = document.createElement("button");

        button.type = "button";

        button.textContent =
            "Quest abgeschlossen · +" + xp + " XP";


        button.addEventListener("click", async () => {

            // Verhindert mehrfaches Klicken.
            button.disabled = true;

            try {

                // Abgeschlossene Quest an PHP senden.
                await datenSenden({

                    aktion: "abschliessen",

                    nutzerQuestId: nutzerQuestId
                });

                // Erfolgsmeldung anzeigen.
                button.textContent =
                    "Geschafft! Deine XP wurden gespeichert.";

                // Aktualisierten Fortschritt laden.
                await laden();

            } catch (fehler) {

                button.disabled = false;

                alert(fehler.message);

                console.error(fehler);
            }
        });


        // ========================================
        // 12. ERGEBNISKARTE ZUSAMMENSETZEN
        // ========================================

        result.append(
            tag,
            heading,
            detail,
            challenge,
            begleitung,
            stimmung,
            button
        );

        // Ergebnis sichtbar machen.
        result.hidden = false;

        result.focus();

        // Nutzer und Ranking neu laden.
        await laden();

    } catch (fehler) {

        $("storageNotice").textContent =
            "Die Daten konnten nicht gespeichert werden.";

        alert(fehler.message);

        console.error(fehler);

    } finally {

        // Formularbutton wieder aktivieren.
        submitButton.disabled = false;
    }
});


// ========================================
// 13. WEBSEITE STARTEN
// ========================================

// Fortschritt anzeigen.
render();

// Gespeicherte Daten aus der Datenbank laden.
laden();