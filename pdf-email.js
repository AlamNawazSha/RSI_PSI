/* =========================================================
   PDF-EMAIL.JS — PDF Generation Module
   =========================================================
   Uses jsPDF + html2canvas for PDF generation (Light Theme)
   ========================================================= */

// ─── PDF Generation ─────────────────────────────────────────

/**
 * Generates a PDF from the results view using html2canvas + jsPDF
 * @returns {Promise<jsPDF>} The generated PDF document
 */
async function generateResultsPDF() {
  const resultsView = document.getElementById('results-view');

  if (!resultsView) {
    throw new Error('Results view not found');
  }

  showLoading('Generating PDF...');

  // Add light theme styling class to body
  document.body.classList.add('pdf-print-mode');

  try {
    // Ensure all accordion content is expanded for PDF
    const accordionItems = resultsView.querySelectorAll('.accordion-item');
    const originalAccordionStates = [];
    accordionItems.forEach(item => {
      originalAccordionStates.push(item.classList.contains('active'));
      item.classList.add('active');
      const content = item.querySelector('.accordion-content');
      if (content) content.style.maxHeight = 'none';
    });

    // Capture the results section with white background
    const cloneContainer = document.createElement('div');
    cloneContainer.style.position = 'absolute';
    cloneContainer.style.top = '0';
    cloneContainer.style.left = '-9999px';
    cloneContainer.style.width = '900px';
    cloneContainer.style.minWidth = '900px';
    cloneContainer.style.padding = '20px';
    cloneContainer.style.backgroundColor = '#ffffff';
    cloneContainer.style.zIndex = '9999';

    const clonedResults = resultsView.cloneNode(true);
    clonedResults.id = 'results-view-clone';
    clonedResults.classList.add('pdf-print-mode');
    clonedResults.style.width = '900px';
    clonedResults.style.minWidth = '900px';
    cloneContainer.appendChild(clonedResults);
    document.body.appendChild(cloneContainer);

    const clonedAccordionItems = clonedResults.querySelectorAll('.accordion-item');
    clonedAccordionItems.forEach(item => {
      item.classList.add('active');
      const content = item.querySelector('.accordion-content');
      if (content) {
        content.style.maxHeight = 'none';
        content.style.display = 'block';
        content.style.padding = '1.5rem';
      }
    });

    const captureWidth = 900;
    const captureHeight = Math.ceil(clonedResults.scrollHeight);

    const canvas = await html2canvas(clonedResults, {
      backgroundColor: '#ffffff',
      scale: Math.min(2, window.devicePixelRatio || 1),
      useCORS: true,
      logging: false,
      width: captureWidth,
      height: captureHeight,
      windowWidth: captureWidth,
      windowHeight: captureHeight,
      scrollX: 0,
      scrollY: 0
    });

    document.body.removeChild(cloneContainer);

    // Restore accordion states
    accordionItems.forEach((item, index) => {
      if (!originalAccordionStates[index]) {
        item.classList.remove('active');
        const content = item.querySelector('.accordion-content');
        if (content) content.style.maxHeight = '0px';
      }
    });

    // Create PDF
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const contentWidth = pageWidth - (margin * 2);

    // Calculate image dimensions
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Get user info for header
    const userName = currentUser ? (currentUser.displayName || currentUser.email) : 'User';
    const assessmentType = appState.quizType === 'psi' ? 'Personality Style Inventory (PSI)' : 'Career Drivers Inventory (RSI)';
    const dateStr = new Date().toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    // Add header to first page (White Background)
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(15, 23, 42); // Dark slate
    pdf.text('Assessment Results Report', margin, 18);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(71, 85, 105); // Slate 600
    pdf.text(`Candidate: ${userName}`, margin, 26);
    pdf.text(`Assessment: ${assessmentType}`, margin, 32);
    pdf.text(`Date: ${dateStr}`, margin, 38);

    // Draw separator line
    pdf.setDrawColor(203, 213, 225); // Slate 300
    pdf.setLineWidth(0.3);
    pdf.line(margin, 42, pageWidth - margin, 42);

    // Add the captured image
    const startY = 46;

    // Handle multi-page if image is too tall
    let remainingHeight = imgHeight;
    let sourceY = 0;
    let currentPage = 0;

    while (remainingHeight > 0) {
      const availableHeight = currentPage === 0 ? (pageHeight - startY - margin) : (pageHeight - margin * 2);
      const drawHeight = Math.min(availableHeight, remainingHeight);

      if (currentPage > 0) {
        pdf.addPage();
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      }

      const yPos = currentPage === 0 ? startY : margin;

      // Create a temporary canvas for the current page portion
      const tempCanvas = document.createElement('canvas');
      const scale = canvas.width / imgWidth;
      tempCanvas.width = canvas.width;
      tempCanvas.height = drawHeight * scale;
      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(canvas,
        0, sourceY * scale,
        canvas.width, drawHeight * scale,
        0, 0,
        canvas.width, drawHeight * scale
      );

      const pageImgData = tempCanvas.toDataURL('image/png');
      pdf.addImage(pageImgData, 'PNG', margin, yPos, imgWidth, drawHeight);

      sourceY += drawHeight;
      remainingHeight -= drawHeight;
      currentPage++;
    }

    // Add footer to last page
    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text('Generated by Personality & Career Anchors Assessment Platform', margin, pageHeight - 5);

    return pdf;
  } catch (error) {
    console.error('PDF generation error:', error);
    throw error;
  } finally {
    // Restore original styling and loading state
    document.body.classList.remove('pdf-print-mode');
    hideLoading();
  }
}

// ─── Download PDF ───────────────────────────────────────────
async function downloadResultsPDF() {
  try {
    const pdf = await generateResultsPDF();
    const typeName = appState.quizType === 'psi' ? 'PSI' : 'RSI';
    const timestamp = new Date().toISOString().split('T')[0];
    pdf.save(`${typeName}_Assessment_Results_${timestamp}.pdf`);
    showToast('PDF downloaded successfully! 📄', 'success');
  } catch (error) {
    showToast('Failed to generate PDF. Please try again.', 'error');
  }
}

// ─── Initialize Print/PDF Button ─────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Update print button to use our PDF generator
  const printBtn = document.getElementById('btn-print');
  if (printBtn) {
    printBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      // Check if jsPDF is available, use it for better PDF
      if (typeof html2canvas !== 'undefined' && typeof window.jspdf !== 'undefined') {
        downloadResultsPDF();
      } else {
        window.print();
      }
    });
  }
});
