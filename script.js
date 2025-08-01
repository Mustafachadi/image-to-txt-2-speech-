import Tesseract from 'tesseract.js';

class OCRTTSApp {
  constructor() {
    this.currentImage = null;
    this.extractedText = '';
    this.currentUtterance = null;
    this.isPlaying = false;
    
    this.initializeElements();
    this.bindEvents();
    this.checkBrowserSupport();
  }

  initializeElements() {
    // Upload elements
    this.uploadArea = document.getElementById('uploadArea');
    this.imageInput = document.getElementById('imageInput');
    this.imagePreview = document.getElementById('imagePreview');
    this.previewImg = document.getElementById('previewImg');
    this.removeImageBtn = document.getElementById('removeImage');

    // Control elements
    this.languageSelect = document.getElementById('languageSelect');
    this.modeRadios = document.querySelectorAll('input[name="mode"]');
    this.processButton = document.getElementById('processButton');

    // Results elements
    this.resultsSection = document.getElementById('resultsSection');
    this.loadingIndicator = document.getElementById('loadingIndicator');
    this.textOutput = document.getElementById('textOutput');
    this.audioOutput = document.getElementById('audioOutput');
    this.extractedTextArea = document.getElementById('extractedText');
    
    // Action buttons
    this.copyTextBtn = document.getElementById('copyText');
    this.downloadTextBtn = document.getElementById('downloadText');
    this.playAudioBtn = document.getElementById('playAudio');
    this.pauseAudioBtn = document.getElementById('pauseAudio');
    this.audioStatus = document.getElementById('audioStatus');

    // Toast
    this.toast = document.getElementById('toast');
  }

  bindEvents() {
    // Upload events
    this.uploadArea.addEventListener('click', () => this.imageInput.click());
    this.uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
    this.uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
    this.uploadArea.addEventListener('drop', this.handleDrop.bind(this));
    this.imageInput.addEventListener('change', this.handleImageSelect.bind(this));
    this.removeImageBtn.addEventListener('click', this.removeImage.bind(this));

    // Control events
    this.processButton.addEventListener('click', this.processImage.bind(this));
    this.modeRadios.forEach(radio => {
      radio.addEventListener('change', this.updateUI.bind(this));
    });

    // Action events
    this.copyTextBtn.addEventListener('click', this.copyText.bind(this));
    this.downloadTextBtn.addEventListener('click', this.downloadText.bind(this));
    this.playAudioBtn.addEventListener('click', this.playAudio.bind(this));
    this.pauseAudioBtn.addEventListener('click', this.pauseAudio.bind(this));
  }

  checkBrowserSupport() {
    if (!('speechSynthesis' in window)) {
      this.showToast('Text-to-Speech is not supported in this browser', 'error');
    }
  }

  handleDragOver(e) {
    e.preventDefault();
    this.uploadArea.classList.add('dragover');
  }

  handleDragLeave(e) {
    e.preventDefault();
    this.uploadArea.classList.remove('dragover');
  }

  handleDrop(e) {
    e.preventDefault();
    this.uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  handleImageSelect(e) {
    const file = e.target.files[0];
    if (file) {
      this.handleFile(file);
    }
  }

  handleFile(file) {
    if (!this.isValidImageFile(file)) {
      this.showToast('Please select a valid JPEG or PNG image', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      this.showToast('File size must be less than 10MB', 'error');
      return;
    }

    this.currentImage = file;
    this.displayImagePreview(file);
    this.processButton.disabled = false;
    this.hideResults();
  }

  isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/png'];
    return validTypes.includes(file.type);
  }

  displayImagePreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.previewImg.src = e.target.result;
      this.uploadArea.style.display = 'none';
      this.imagePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }

  removeImage() {
    this.currentImage = null;
    this.uploadArea.style.display = 'block';
    this.imagePreview.style.display = 'none';
    this.processButton.disabled = true;
    this.imageInput.value = '';
    this.hideResults();
  }

  hideResults() {
    this.resultsSection.style.display = 'none';
    this.textOutput.style.display = 'none';
    this.audioOutput.style.display = 'none';
    this.loadingIndicator.style.display = 'none';
  }

  updateUI() {
    const selectedMode = document.querySelector('input[name="mode"]:checked').value;
    // UI updates will be handled during processing
  }

  async processImage() {
    if (!this.currentImage) return;

    const selectedMode = document.querySelector('input[name="mode"]:checked').value;
    const selectedLanguage = this.languageSelect.value;

    this.showLoading();

    try {
      // Extract text using OCR
      const text = await this.extractTextFromImage(this.currentImage, selectedLanguage);
      this.extractedText = text;

      if (selectedMode === 'ocr') {
        this.showTextResults(text, selectedLanguage);
      } else {
        this.showAudioResults(text, selectedLanguage);
      }

      this.showToast('Processing completed successfully!', 'success');
    } catch (error) {
      console.error('Processing error:', error);
      this.showToast('Error processing image. Please try again.', 'error');
      this.hideResults();
    }
  }

  showLoading() {
    this.resultsSection.style.display = 'block';
    this.loadingIndicator.style.display = 'block';
    this.textOutput.style.display = 'none';
    this.audioOutput.style.display = 'none';
  }

  async extractTextFromImage(imageFile, language) {
    try {
      const { data: { text } } = await Tesseract.recognize(
        imageFile,
        language,
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              const progress = Math.round(m.progress * 100);
              this.loadingIndicator.querySelector('p').textContent = 
                `Processing your image... ${progress}%`;
            }
          }
        }
      );
      return text.trim();
    } catch (error) {
      throw new Error('Failed to extract text from image');
    }
  }

  showTextResults(text, language) {
    this.loadingIndicator.style.display = 'none';
    this.textOutput.style.display = 'block';
    this.audioOutput.style.display = 'none';

    this.extractedTextArea.value = text;
    
    // Set text direction for RTL languages
    if (this.isRTLLanguage(language)) {
      this.extractedTextArea.setAttribute('dir', 'rtl');
    } else {
      this.extractedTextArea.setAttribute('dir', 'ltr');
    }

    if (!text) {
      this.extractedTextArea.value = 'No text was detected in the image.';
    }
  }

  showAudioResults(text, language) {
    this.loadingIndicator.style.display = 'none';
    this.textOutput.style.display = 'none';
    this.audioOutput.style.display = 'block';

    if (!text) {
      this.audioStatus.textContent = 'No text detected for speech synthesis';
      this.playAudioBtn.disabled = true;
      return;
    }

    this.audioStatus.textContent = 'Ready to play';
    this.playAudioBtn.disabled = false;
  }

  isRTLLanguage(language) {
    const rtlLanguages = ['ara', 'heb', 'fas', 'urd'];
    return rtlLanguages.includes(language);
  }

  async copyText() {
    try {
      await navigator.clipboard.writeText(this.extractedTextArea.value);
      this.showToast('Text copied to clipboard!', 'success');
    } catch (error) {
      this.showToast('Failed to copy text', 'error');
    }
  }

  downloadText() {
    const text = this.extractedTextArea.value;
    if (!text) return;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extracted-text.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showToast('Text file downloaded!', 'success');
  }

  playAudio() {
    if (!this.extractedText) return;

    // Stop any current speech
    if (this.currentUtterance) {
      speechSynthesis.cancel();
    }

    const selectedLanguage = this.languageSelect.value;
    const speechLang = this.getSpeechLanguageCode(selectedLanguage);

    this.currentUtterance = new SpeechSynthesisUtterance(this.extractedText);
    this.currentUtterance.lang = speechLang;
    this.currentUtterance.rate = 0.9;
    this.currentUtterance.pitch = 1;
    this.currentUtterance.volume = 1;

    this.currentUtterance.onstart = () => {
      this.isPlaying = true;
      this.playAudioBtn.style.display = 'none';
      this.pauseAudioBtn.style.display = 'flex';
      this.audioStatus.textContent = 'Playing...';
    };

    this.currentUtterance.onend = () => {
      this.isPlaying = false;
      this.playAudioBtn.style.display = 'flex';
      this.pauseAudioBtn.style.display = 'none';
      this.audioStatus.textContent = 'Playback completed';
    };

    this.currentUtterance.onerror = (error) => {
      console.error('Speech synthesis error:', error);
      this.showToast('Error playing audio', 'error');
      this.isPlaying = false;
      this.playAudioBtn.style.display = 'flex';
      this.pauseAudioBtn.style.display = 'none';
      this.audioStatus.textContent = 'Error occurred';
    };

    speechSynthesis.speak(this.currentUtterance);
  }

  pauseAudio() {
    if (this.isPlaying) {
      speechSynthesis.cancel();
      this.isPlaying = false;
      this.playAudioBtn.style.display = 'flex';
      this.pauseAudioBtn.style.display = 'none';
      this.audioStatus.textContent = 'Playback stopped';
    }
  }

  getSpeechLanguageCode(ocrLanguage) {
    const languageMap = {
      'eng': 'en-US',
      'ara': 'ar-SA',
      'fra': 'fr-FR',
      'spa': 'es-ES',
      'deu': 'de-DE',
      'ita': 'it-IT',
      'por': 'pt-PT',
      'rus': 'ru-RU',
      'chi_sim': 'zh-CN',
      'jpn': 'ja-JP'
    };
    return languageMap[ocrLanguage] || 'en-US';
  }

  showToast(message, type = 'info') {
    this.toast.textContent = message;
    this.toast.className = `toast ${type}`;
    this.toast.classList.add('show');

    setTimeout(() => {
      this.toast.classList.remove('show');
    }, 3000);
  }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new OCRTTSApp();
});