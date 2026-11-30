/* humankind.333.eco: the language, set in <head> before the first paint (earth.333.eco's order, /build Default 3): a stored choice,
   then the browser's language, then the timezone as the last tiebreak only. Storage in try/catch: a blocked store means "ask again". */
(function () {
    var root = document.documentElement;
    function get() { try { return localStorage.getItem("lang"); } catch (e) { return null; } }
    function put(v) { try { localStorage.setItem("lang", v); } catch (e) { /* a private window: the choice lasts this page */ } }
    function detect() {
        var s = get();
        if (s === "en" || s === "km") return s;
        if ((navigator.language || "").toLowerCase().indexOf("km") === 0) return "km";
        try { if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Phnom_Penh") return "km"; } catch (e) { /* only a tiebreak */ }
        return "en";
    }
    var lang = detect();
    function apply() {
        root.setAttribute("data-lang", lang); root.lang = lang;
        var bs = document.querySelectorAll("[data-set-lang]");
        for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", String(bs[i].getAttribute("data-set-lang") === lang));
        document.dispatchEvent(new Event("langchange"));
    }
    apply();
    document.addEventListener("DOMContentLoaded", function () {
        apply();
        document.addEventListener("click", function (e) {
            var b = e.target.closest && e.target.closest("[data-set-lang]");
            if (b) { lang = b.getAttribute("data-set-lang"); put(lang); apply(); }
        });
    });
})();
