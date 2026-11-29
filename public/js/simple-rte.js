/*
 * Minimal rich text editor used for the ECG / Echo report fields.
 *
 * Replaces the bundled richtexteditor (public/richtexteditor/rte.js), an
 * evaluation build that now forces itself read-only. Keeps the same
 * surface the views use: `new RichTextEditor(selector, options)`,
 * `getHTMLCode()`, `setHTMLCode(html)`, and the original <textarea>'s
 * `.value` always holds the current HTML.
 */
(function (global) {
    'use strict';

    var STYLE_ID = 'simple-rte-style';
    var CSS = [
        '.simple-rte{border:1px solid #ced4da;border-radius:4px;background:#fff}',
        '.simple-rte-toolbar{display:flex;flex-wrap:wrap;gap:4px;padding:6px;border-bottom:1px solid #e9ecef;background:#f8f9fa}',
        '.simple-rte-toolbar button{min-width:32px;padding:2px 8px;border:1px solid #ced4da;border-radius:3px;background:#fff;cursor:pointer;font-size:13px;line-height:1.6}',
        '.simple-rte-toolbar button:hover{background:#e9ecef}',
        '.simple-rte-toolbar button.active{background:#dee2e6}',
        '.simple-rte-area{min-height:200px;max-height:500px;overflow:auto;padding:10px;outline:none}',
        '.simple-rte-area:focus{box-shadow:inset 0 0 0 2px rgba(89,195,183,.35)}',
        '.simple-rte-area p{margin:0 0 6px}'
    ].join('');

    var BUTTONS = [
        { cmd: 'bold', label: '<b>B</b>', title: 'Bold' },
        { cmd: 'italic', label: '<i>I</i>', title: 'Italic' },
        { cmd: 'underline', label: '<u>U</u>', title: 'Underline' },
        { cmd: 'insertUnorderedList', label: '&bull; List', title: 'Bulleted list' },
        { cmd: 'insertOrderedList', label: '1. List', title: 'Numbered list' },
        { cmd: 'undo', label: '&#8630;', title: 'Undo' },
        { cmd: 'redo', label: '&#8631;', title: 'Redo' },
        { cmd: 'removeFormat', label: 'Clear', title: 'Clear formatting' }
    ];
    var STATEFUL = { bold: 1, italic: 1, underline: 1, insertUnorderedList: 1, insertOrderedList: 1 };

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    function RichTextEditor(target, options) {
        var textarea = typeof target === 'string' ? document.querySelector(target) : target;
        if (!textarea) throw new Error('RichTextEditor: element not found: ' + target);
        injectStyle();

        this.options = options || {};
        this.textarea = textarea;

        var wrap = document.createElement('div');
        wrap.className = 'simple-rte';

        var toolbar = document.createElement('div');
        toolbar.className = 'simple-rte-toolbar';

        var area = document.createElement('div');
        area.className = 'simple-rte-area';
        area.contentEditable = 'true';
        area.setAttribute('role', 'textbox');
        area.setAttribute('aria-multiline', 'true');
        area.innerHTML = textarea.value.trim();

        var self = this;
        this.area = area;
        this.buttons = {};

        BUTTONS.forEach(function (b) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.innerHTML = b.label;
            btn.title = b.title;
            // Keep the text selection inside the editor when the button is pressed.
            btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
            btn.addEventListener('click', function () {
                area.focus();
                document.execCommand(b.cmd, false, null);
                self._sync();
            });
            self.buttons[b.cmd] = btn;
            toolbar.appendChild(btn);
        });

        area.addEventListener('input', function () { self._sync(); });
        area.addEventListener('keyup', function () { self._refreshState(); });
        area.addEventListener('mouseup', function () { self._refreshState(); });
        // Paste as plain text so formatting from Word/web pages does not break the printout.
        area.addEventListener('paste', function (e) {
            var data = e.clipboardData || global.clipboardData;
            if (!data) return;
            e.preventDefault();
            document.execCommand('insertText', false, data.getData('text/plain'));
        });

        wrap.appendChild(toolbar);
        wrap.appendChild(area);
        textarea.style.display = 'none';
        textarea.parentNode.insertBefore(wrap, textarea.nextSibling);
        this.container = wrap;

        this._sync();
    }

    RichTextEditor.prototype._sync = function () {
        this.textarea.value = this.area.innerHTML;
        this._refreshState();
    };

    RichTextEditor.prototype._refreshState = function () {
        if (!this.area.contains(document.getSelection && document.getSelection().anchorNode)) return;
        for (var cmd in STATEFUL) {
            var on = false;
            try { on = document.queryCommandState(cmd); } catch (e) { /* unsupported */ }
            this.buttons[cmd].classList.toggle('active', on);
        }
    };

    RichTextEditor.prototype.getHTMLCode = function () {
        return this.area.innerHTML;
    };

    RichTextEditor.prototype.setHTMLCode = function (html) {
        this.area.innerHTML = html == null ? '' : String(html);
        this._sync();
    };

    RichTextEditor.prototype.getText = function () {
        return this.area.innerText;
    };

    RichTextEditor.prototype.setReadOnly = function (readOnly) {
        this.area.contentEditable = readOnly ? 'false' : 'true';
    };

    RichTextEditor.prototype.getReadOnly = function () {
        return this.area.contentEditable !== 'true';
    };

    RichTextEditor.prototype.focus = function () {
        this.area.focus();
    };

    global.RichTextEditor = RichTextEditor;
})(window);
