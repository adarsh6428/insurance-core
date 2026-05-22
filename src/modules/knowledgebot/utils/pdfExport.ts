/**
 * PDF and Text export utilities for chat conversations
 */
import type { ChatMessage } from '../types';

/**
 * Export chat messages as a PDF document using jsPDF
 */
export async function exportChatAsPdf(messages: ChatMessage[], sessionId: string): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const checkPageBreak = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text('Knowledge Chat Export', margin, y);
  y += 8;

  // Subtitle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Session: ${sessionId}`, margin, y);
  y += 5;
  doc.text(`Exported: ${new Date().toLocaleString()}`, margin, y);
  y += 5;
  doc.text(`Messages: ${messages.filter(m => m.id !== 'welcome').length}`, margin, y);
  y += 4;

  // Separator line
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Messages
  const realMessages = messages.filter(m => m.id !== 'welcome');
  for (const msg of realMessages) {
    // Role label
    checkPageBreak(20);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    if (msg.role === 'user') {
      doc.setTextColor(41, 98, 255); // blue
      doc.text('You', margin, y);
    } else {
      doc.setTextColor(16, 163, 127); // green
      doc.text('Assistant', margin, y);
    }

    // Timestamp
    const timestamp = new Date(msg.timestamp).toLocaleString();
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(timestamp, pageWidth - margin, y, { align: 'right' });
    y += 6;

    // Content
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85); // slate-700
    const lines = doc.splitTextToSize(msg.content, maxWidth);
    for (const line of lines) {
      checkPageBreak(5);
      doc.text(line, margin, y);
      y += 4.5;
    }

    // Sources
    if (msg.sources && msg.sources.length > 0) {
      y += 2;
      checkPageBreak(10);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text('Sources:', margin, y);
      y += 4;
      for (const src of msg.sources) {
        checkPageBreak(5);
        const srcText = `  - ${src.title} (${Math.round(src.similarity * 100)}% match)`;
        doc.text(srcText, margin, y);
        y += 4;
      }
    }

    // Separator
    y += 3;
    checkPageBreak(4);
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
  }

  // Download
  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`chat-export-${sessionId.slice(0, 8)}-${dateStr}.pdf`);
}

/**
 * Export chat messages as a plain text file
 */
export function exportChatAsText(messages: ChatMessage[], sessionId: string): void {
  const lines = messages
    .filter(m => m.id !== 'welcome')
    .map(m => {
      const time = new Date(m.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      const role = m.role === 'user' ? 'You' : 'Assistant';
      let entry = `[${time}] ${role}:\n${m.content}\n`;
      if (m.sources && m.sources.length > 0) {
        entry += `  Sources: ${m.sources.map(s => `${s.title} (${Math.round(s.similarity * 100)}%)`).join(', ')}\n`;
      }
      return entry;
    });

  const text = [
    'Knowledge Chat Export',
    `Session: ${sessionId}`,
    `Date: ${new Date().toLocaleDateString()}`,
    '='.repeat(50),
    '',
    ...lines,
  ].join('\n');

  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chat-export-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
