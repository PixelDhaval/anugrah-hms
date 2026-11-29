/*
 * Prints the ECG or Echo report from the prescription page on its own,
 * laid out for the hospital letterhead like the prescription printout.
 *
 * Usage: <button data-cardio-print="ecg" data-editor="electro_cg">Print ECG Report</button>
 * The report body is the editor's HTML (its <textarea> holds it); patient
 * details are read from the form fields on the page.
 */
(function () {
    'use strict';

    var TITLES = { ecg: 'ECG Report', echo: 'Echo Cardiogram Report' };

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function field(id) {
        var el = document.getElementById(id);
        return el ? el.value : '';
    }

    function today() {
        var d = new Date();
        return String(d.getDate()).padStart(2, '0') + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' + d.getFullYear();
    }

    function printCardioReport(kind, editorId) {
        var title = TITLES[kind] || 'Report';
        var editor = document.getElementById(editorId);
        if (!editor) return;
        var report = editor.value || '';

        var params = new URLSearchParams(window.location.search);
        var doctorEl = document.getElementById('login-name');
        var doctor = doctorEl ? doctorEl.textContent.trim() : '';
        if (doctor === 'undefined') doctor = ''; // name not loaded yet

        var html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
            '<title>' + escapeHtml(title) + ' - ' + escapeHtml(field('patientName')) + '</title>' +
            '<style>' +
            '* { font-size: 20px; }' +
            'body { margin: 0; }' +
            '.container { width: 18.08cm; margin: 0; padding: 0 50px 0 100px; }' +
            '.patient-details { display: flex; justify-content: space-between; padding-bottom: 10px; border-bottom: 1px solid #000; }' +
            // The saved template pushes its heading 125px down; the patient block already fills that space.
            '.report h1, .report h2, .report h3 { margin: 24px 0 16px !important; text-align: center; font-size: 26px; }' +
            '.report p { margin: 0 0 12px; }' +
            '.doctor-sign { text-align: right; margin-top: 100px; }' +
            '@media print { @page { margin: 220px 50px 50px 20px; } }' +
            '</style></head><body><div class="container">' +
            '<div class="patient-details"><div>' +
            '<b>ID:</b> ' + escapeHtml(params.get('patientId') || '') + '<br>' +
            '<b>Name:</b> ' + escapeHtml(field('patientName')) + '<br>' +
            '<b>Age:</b> ' + escapeHtml(field('patientAge')) + ' &nbsp;&nbsp;&nbsp; ' +
            '<b>Gender:</b> ' + escapeHtml(field('patientGender')) +
            '</div><div><b>Date:</b> ' + today() + '</div></div>' +
            '<div class="report">' + report + '</div>' +
            '<div class="doctor-sign">Dr. ' + escapeHtml(doctor) + '<br>(M.B.B.S., M.D.)</div>' +
            '</div></body></html>';

        printHtml(html);
    }

    // Prints through a hidden frame on this page rather than a pop-up window: nothing for a
    // pop-up blocker to stop, and the frame is only removed after printing has finished
    // (closing a pop-up straight after print() kills the dialog in some browsers).
    function printHtml(html) {
        var old = document.getElementById('cardio-print-frame');
        if (old) old.remove();

        var frame = document.createElement('iframe');
        frame.id = 'cardio-print-frame';
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
        document.body.appendChild(frame);

        var doc = frame.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();

        var printed = false;
        function doPrint() {
            if (printed) return;
            printed = true;
            var win = frame.contentWindow;
            win.addEventListener('afterprint', function () { setTimeout(function () { frame.remove(); }, 0); });
            win.focus();
            win.print();
        }
        // Fonts must be ready or the first page can print in the fallback font.
        (doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()).then(doPrint, doPrint);
    }

    document.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cardio-print]');
        if (!btn) return;
        e.preventDefault();
        printCardioReport(btn.getAttribute('data-cardio-print'), btn.getAttribute('data-editor'));
    });

    function textOf(html, dropLabels) {
        var div = document.createElement('div');
        div.innerHTML = html || '';
        if (dropLabels) div.querySelectorAll('h1,h2,h3,strong,b').forEach(function (el) { el.remove(); });
        return div.textContent.replace(/\s+/g, '');
    }

    // True when a saved report was actually filled in: it has text beyond the headings and
    // labels, and differs from the page's default template (Echo's template is pre-filled
    // with normal findings, and prescriptions store the template even when unused).
    function hasCardioFindings(html, templateHtml) {
        if (textOf(html, true) === '') return false;
        return templateHtml == null || textOf(html, false) !== textOf(templateHtml, false);
    }

    window.printCardioReport = printCardioReport;
    window.hasCardioFindings = hasCardioFindings;
})();
