// Meme Generator Application
class MemeGenerator {
    constructor() {
        this.canvas = document.getElementById('memeCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.currentImage = null;
        this.textElements = [];
        this.selectedTextIndex = -1;
        
        // Template gallery - local assets and uploaded images
        this.templates = [
            {
                name: 'Meme Template 1',
                url: 'assets/meme1.jpg'
            },
            {
                name: 'Meme Template 2',
                url: 'assets/meme2.jpeg'
            },
            {
                name: 'Meme Template 3',
                url: 'assets/meme3.png'
            },
            {
                name: 'Meme Template 4',
                url: 'assets/meme4.png'
            }
        ];
        
        this.init();
    }
    
    init() {
        this.loadGallery();
        this.setupEventListeners();
    }
    
    loadGallery() {
        const gallery = document.getElementById('gallery');
        gallery.innerHTML = '';
        
        this.templates.forEach((template, index) => {
            const item = document.createElement('div');
            item.className = 'gallery-item';
            item.dataset.index = index;
            
            const img = document.createElement('img');
            img.src = template.url;
            img.alt = template.name;
            img.loading = 'lazy';
            
            // Handle image load errors
            img.onerror = () => {
                img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ETemplate%3C/text%3E%3C/svg%3E';
            };
            
            item.appendChild(img);
            item.addEventListener('click', () => this.selectTemplate(index));
            gallery.appendChild(item);
        });
    }
    
    selectTemplate(index) {
        const template = this.templates[index];
        
        // Update gallery selection
        document.querySelectorAll('.gallery-item').forEach((item, i) => {
            if (i === index) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });
        
        // Load image
        const img = new Image();
        
        img.onload = () => {
            this.currentImage = img;
            this.canvas.width = img.width;
            this.canvas.height = img.height;
            this.render();
            
            // Update position sliders max values
            document.getElementById('textX').max = img.width;
            document.getElementById('textY').max = img.height;
            
            // Show canvas, hide placeholder
            this.canvas.classList.add('active');
            document.getElementById('canvasPlaceholder').classList.add('hidden');
            document.getElementById('downloadBtn').disabled = false;
        };
        
        img.onerror = () => {
            alert('Failed to load template image. Please try another template.');
        };
        
        img.src = template.url;
    }
    
    setupEventListeners() {
        // Add text button
        document.getElementById('addTextBtn').addEventListener('click', () => {
            this.addText();
        });
        
        // Font size slider
        const fontSizeSlider = document.getElementById('fontSize');
        fontSizeSlider.addEventListener('input', (e) => {
            document.getElementById('fontSizeValue').textContent = e.target.value + 'px';
            if (this.selectedTextIndex >= 0) {
                this.textElements[this.selectedTextIndex].fontSize = parseInt(e.target.value);
                this.render();
            }
        });
        
        // Position sliders
        const textXSlider = document.getElementById('textX');
        const textYSlider = document.getElementById('textY');
        
        textXSlider.addEventListener('input', (e) => {
            document.getElementById('textXValue').textContent = e.target.value + 'px';
            if (this.selectedTextIndex >= 0) {
                this.textElements[this.selectedTextIndex].x = parseInt(e.target.value);
                this.render();
            }
        });
        
        textYSlider.addEventListener('input', (e) => {
            document.getElementById('textYValue').textContent = e.target.value + 'px';
            if (this.selectedTextIndex >= 0) {
                this.textElements[this.selectedTextIndex].y = parseInt(e.target.value);
                this.render();
            }
        });
        
        // Text input - update selected text in real-time
        document.getElementById('textInput').addEventListener('input', (e) => {
            if (this.selectedTextIndex >= 0) {
                this.textElements[this.selectedTextIndex].text = e.target.value;
                this.render();
            }
        });
        
        // Text color picker
        document.getElementById('textColor').addEventListener('input', (e) => {
            if (this.selectedTextIndex >= 0) {
                this.textElements[this.selectedTextIndex].color = e.target.value;
                this.render();
            }
        });
        
        // Download button
        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadMeme();
        });
        
        // File upload
        const fileInput = document.getElementById('fileInput');
        fileInput.addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });
        
        // Upload button
        document.getElementById('uploadBtn').addEventListener('click', () => {
            fileInput.click();
        });
        
        // Canvas click to select text
        this.canvas.addEventListener('click', (e) => {
            this.handleCanvasClick(e);
        });
    }
    
    handleFileUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        // Validate file type
        if (!file.type.match('image.*')) {
            alert('Please select an image file!');
            return;
        }
        
        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('File size must be less than 10MB!');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
            const imageUrl = event.target.result;
            
            // Add to templates
            const template = {
                name: file.name,
                url: imageUrl,
                isUploaded: true
            };
            
            this.templates.push(template);
            this.loadGallery();
            
            // Select the newly uploaded template
            this.selectTemplate(this.templates.length - 1);
        };
        
        reader.readAsDataURL(file);
        
        // Reset file input
        e.target.value = '';
    }
    
    addText() {
        const textInput = document.getElementById('textInput');
        const text = textInput.value.trim();
        
        if (!text) {
            alert('Please enter some text!');
            return;
        }
        
        if (!this.currentImage) {
            alert('Please select a template first!');
            return;
        }
        
        const fontSize = parseInt(document.getElementById('fontSize').value);
        const x = parseInt(document.getElementById('textX').value);
        const y = parseInt(document.getElementById('textY').value);
        const color = document.getElementById('textColor').value;
        
        const textElement = {
            text: text,
            x: x,
            y: y,
            fontSize: fontSize,
            color: color
        };
        
        this.textElements.push(textElement);
        this.selectTextElement(this.textElements.length - 1);
        
        // Clear input
        textInput.value = '';
        
        this.render();
        this.updateTextElementsList();
    }
    
    selectTextElement(index) {
        this.selectedTextIndex = index;
        
        if (index >= 0 && index < this.textElements.length) {
            const element = this.textElements[index];
            
            // Update controls
            document.getElementById('textInput').value = element.text;
            document.getElementById('fontSize').value = element.fontSize;
            document.getElementById('fontSizeValue').textContent = element.fontSize + 'px';
            document.getElementById('textColor').value = element.color || '#ffffff';
            document.getElementById('textX').value = element.x;
            document.getElementById('textXValue').textContent = element.x + 'px';
            document.getElementById('textY').value = element.y;
            document.getElementById('textYValue').textContent = element.y + 'px';
        }
        
        this.updateTextElementsList();
        this.render();
    }
    
    handleCanvasClick(e) {
        if (this.textElements.length === 0) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        // Find closest text element (simple distance check)
        let closestIndex = -1;
        let minDistance = Infinity;
        
        this.textElements.forEach((element, index) => {
            // Calculate multiline text bounds
            const ctx = this.ctx;
            ctx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
            const lines = element.text.split('\n');
            const lineHeight = element.fontSize * 1.2;
            
            let maxWidth = 0;
            lines.forEach((line) => {
                const metrics = ctx.measureText(line);
                maxWidth = Math.max(maxWidth, metrics.width);
            });
            const textHeight = lines.length * lineHeight;
            
            // Check if click is within text bounds (with some padding)
            const padding = 20;
            if (x >= element.x - padding && 
                x <= element.x + maxWidth + padding &&
                y >= element.y - padding && 
                y <= element.y + textHeight + padding) {
                
                const centerX = element.x + maxWidth / 2;
                const centerY = element.y + textHeight / 2;
                const distance = Math.sqrt(
                    Math.pow(x - centerX, 2) + 
                    Math.pow(y - centerY, 2)
                );
                
                if (distance < minDistance) {
                    minDistance = distance;
                    closestIndex = index;
                }
            }
        });
        
        if (closestIndex >= 0) {
            this.selectTextElement(closestIndex);
        } else {
            this.selectedTextIndex = -1;
            this.updateTextElementsList();
        }
    }
    
    render() {
        if (!this.currentImage) return;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw image
        this.ctx.drawImage(this.currentImage, 0, 0);
        
        // Draw text elements
        this.textElements.forEach((element, index) => {
            this.drawText(element, index === this.selectedTextIndex);
        });
    }
    
    drawText(element, isSelected) {
        const ctx = this.ctx;
        
        // Set font
        ctx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        
        // Split text into lines
        const lines = element.text.split('\n');
        const lineHeight = element.fontSize * 1.2; // Line height with spacing
        
        // Calculate text dimensions for selection box
        let maxWidth = 0;
        let totalHeight = 0;
        
        lines.forEach((line) => {
            const metrics = ctx.measureText(line);
            maxWidth = Math.max(maxWidth, metrics.width);
        });
        totalHeight = lines.length * lineHeight;
        
        // Draw text with customizable color fill and black border
        ctx.strokeStyle = 'black';
        ctx.lineWidth = Math.max(6, element.fontSize / 8); // Thicker proportional border width
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        
        // Draw each line
        lines.forEach((line, index) => {
            const y = element.y + (index * lineHeight);
            
            // Draw stroke (border) first
            ctx.strokeText(line, element.x, y);
            
            // Then draw fill (customizable color text)
            ctx.fillStyle = element.color || '#ffffff';
            ctx.fillText(line, element.x, y);
        });
        
        // Highlight selected text
        if (isSelected) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(
                element.x - 5,
                element.y - 5,
                maxWidth + 10,
                totalHeight + 10
            );
            ctx.setLineDash([]);
        }
    }
    
    updateTextElementsList() {
        const list = document.getElementById('textElementsList');
        list.innerHTML = '';
        
        if (this.textElements.length === 0) {
            list.innerHTML = '<li class="empty-message">No text added yet</li>';
            return;
        }
        
        this.textElements.forEach((element, index) => {
            const li = document.createElement('li');
            if (index === this.selectedTextIndex) {
                li.classList.add('selected');
            }
            
            const content = document.createElement('span');
            content.className = 'text-element-content';
            content.textContent = element.text || '(empty)';
            
            const actions = document.createElement('div');
            actions.className = 'text-element-actions';
            
            const editBtn = document.createElement('button');
            editBtn.className = 'btn-small btn-edit';
            editBtn.textContent = 'Edit';
            editBtn.addEventListener('click', () => {
                this.selectTextElement(index);
            });
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-small btn-delete';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => {
                this.deleteTextElement(index);
            });
            
            actions.appendChild(editBtn);
            actions.appendChild(deleteBtn);
            
            li.appendChild(content);
            li.appendChild(actions);
            list.appendChild(li);
        });
    }
    
    deleteTextElement(index) {
        this.textElements.splice(index, 1);
        
        if (this.selectedTextIndex === index) {
            this.selectedTextIndex = -1;
            document.getElementById('textInput').value = '';
        } else if (this.selectedTextIndex > index) {
            this.selectedTextIndex--;
        }
        
        this.render();
        this.updateTextElementsList();
    }
    
    downloadMeme() {
        if (!this.currentImage || this.textElements.length === 0) {
            alert('Please add some text to your meme first!');
            return;
        }
        
        // Create a temporary canvas for download (to ensure quality)
        const downloadCanvas = document.createElement('canvas');
        downloadCanvas.width = this.canvas.width;
        downloadCanvas.height = this.canvas.height;
        const downloadCtx = downloadCanvas.getContext('2d');
        
        // Draw image
        downloadCtx.drawImage(this.currentImage, 0, 0);
        
        // Draw all text elements
        this.textElements.forEach((element) => {
            downloadCtx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
            downloadCtx.textAlign = 'left';
            downloadCtx.textBaseline = 'top';
            
            downloadCtx.strokeStyle = 'black';
            downloadCtx.lineWidth = Math.max(6, element.fontSize / 8); // Thicker border
            downloadCtx.lineJoin = 'round';
            downloadCtx.miterLimit = 2;
            
            // Split text into lines and draw each line
            const lines = element.text.split('\n');
            const lineHeight = element.fontSize * 1.2;
            
            lines.forEach((line, index) => {
                const y = element.y + (index * lineHeight);
                downloadCtx.strokeText(line, element.x, y);
                downloadCtx.fillStyle = element.color || '#ffffff';
                downloadCtx.fillText(line, element.x, y);
            });
        });
        
        // Convert to blob and download
        downloadCanvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `meme-${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 'image/png');
    }
}

// Initialize the meme generator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MemeGenerator();
});

