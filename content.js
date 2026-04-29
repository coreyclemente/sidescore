(function () {
  "use strict";

  var MAX_POLL_ATTEMPTS = 30;
  var POLL_INTERVAL_MS = 1000;
  var DEBOUNCE_MS = 200;

  // TODO: These match Jira's out-of-the-box time tracking config. Instances with
  // customized working hours/days will get incorrect day and week conversions.
  var HOURS_PER_DAY = 8;
  var DAYS_PER_WEEK = 5;

  var ESTIMATE_MODE = Object.freeze({
    TIME: "time",
    POINTS: "points"
  });

  var SELECTORS = {
    board: '[data-testid="software-board.board-area"]',
    column: '[data-testid="platform-board-kit.ui.column.draggable-column.styled-wrapper"]',
    columnName: '[data-testid="platform-board-kit.common.ui.column-header.editable-title.column-title.column-name"]',
    columnHeader: '[data-testid="platform-board-kit.common.ui.column-header.header.column-header-container"]',
    estimate: '[data-testid="software-board.common.fields.estimate-field.static.estimate-wrapper"], [data-testid="issue-field-story-point-estimate-readview-card.ui.story-point-estimate.badge"]'
  };

  // Returns ESTIMATE_MODE.TIME if any estimate in the column carries a Jira time-unit
  // suffix (w/d/h/m), otherwise ESTIMATE_MODE.POINTS. Defensive: missing nodes/text
  // fall through safely.
  function detectMode(col) {
    try {
      var nodes = col.querySelectorAll(SELECTORS.estimate);
      for (var i = 0; i < nodes.length; i++) {
        var text = nodes[i] && nodes[i].textContent;
        if (text && /\d\s*[wdhm]\b/i.test(text)) return ESTIMATE_MODE.TIME;
      }
    } catch (e) {
      return ESTIMATE_MODE.POINTS;
    }
    return ESTIMATE_MODE.POINTS;
  }

  // Sum all time-unit tokens in the column's estimate cells, normalized to hours.
  // Defensive throughout: never throws, ignores anything unparseable, returns 0 on failure.
  function sumTimeHours(col) {
    var totalHours = 0;
    try {
      var nodes = col.querySelectorAll(SELECTORS.estimate);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!el) continue;
        var text = (el.textContent || "").trim();
        if (!text) continue;

        // Fresh regex per text so lastIndex is local — no cross-call side effects.
        var tokenRe = /(\d*\.?\d+)\s*([wdhm])\b/gi;
        var m;
        while ((m = tokenRe.exec(text)) !== null) {
          var value = parseFloat(m[1]);
          if (!isFinite(value) || value < 0) continue;
          switch (m[2].toLowerCase()) {
            case "w": totalHours += value * DAYS_PER_WEEK * HOURS_PER_DAY; break;
            case "d": totalHours += value * HOURS_PER_DAY; break;
            case "h": totalHours += value; break;
            case "m": totalHours += value / 60; break;
          }
        }
      }
    } catch (e) {
      return 0;
    }
    return totalHours;
  }

  function formatHours(hours) {
    return (Math.round(hours * 100) / 100) + "h";
  }

  function debounce(fn, delay) {
    var timer = null;
    return function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(fn, delay);
    };
  }

  function update() {
    // Remove existing badges
    document.querySelectorAll("[data-sp-badge]").forEach(function (el) {
      el.remove();
    });

    var columns = document.querySelectorAll(SELECTORS.column);

    columns.forEach(function (col) {
      var label;
      if (detectMode(col) === ESTIMATE_MODE.TIME) {
        label = formatHours(sumTimeHours(col));
      } else {
        // Sum story points in this column
        var total = 0;
        col.querySelectorAll(SELECTORS.estimate).forEach(function (el) {
          var parsed = parseFloat(el.textContent.trim());
          if (!isNaN(parsed)) total += parsed;
        });
        label = total + " SP";
      }

      // Find the column header to inject badge into
      var header = col.querySelector(SELECTORS.columnHeader);
      if (!header) return;

      var badge = document.createElement("span");
      badge.className = "sp-badge";
      badge.setAttribute("data-sp-badge", "true");
      badge.textContent = label;

      header.appendChild(badge);
    });
  }

  function init(board) {
    var observer;

    function safeUpdate() {
      if (observer) observer.disconnect();
      update();
      if (observer) observer.observe(board, { childList: true, subtree: true });
    }

    // Initial scan
    safeUpdate();

    // Watch for DOM changes (card moves, additions, removals)
    observer = new MutationObserver(debounce(safeUpdate, DEBOUNCE_MS));
    observer.observe(board, { childList: true, subtree: true });
  }

  function waitForBoard() {
    var attempts = 0;
    var interval = setInterval(function () {
      attempts++;
      var board = document.querySelector(SELECTORS.board);
      if (board) {
        clearInterval(interval);
        init(board);
      } else if (attempts >= MAX_POLL_ATTEMPTS) {
        clearInterval(interval);
      }
    }, POLL_INTERVAL_MS);
  }

  waitForBoard();
})();
