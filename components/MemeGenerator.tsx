'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { db } from '@/lib/instantdb';
import { tx } from '@instantdb/react';
import { useRouter } from 'next/navigation';

interface TextElement {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
}

interface Template {
  name: string;
  url: string;
  isUploaded?: boolean;
}

interface DragState {
  isDragging: boolean;
  dragType: 'move' | 'resize' | null;
  dragCorner: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | null;
  dragStartX: number;
  dragStartY: number;
  dragStartElementX: number;
  dragStartElementY: number;
  dragStartFontSize: number;
  dragAnchorX: number;
  dragAnchorY: number;
  dragStartDistance: number;
}

export default function MemeGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = db.useAuth();
  const router = useRouter();
  
  const [currentImage, setCurrentImage] = useState<HTMLImageElement | null>(null);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [selectedTextIndex, setSelectedTextIndex] = useState<number>(-1);
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState<number>(-1);
  const [isPosting, setIsPosting] = useState(false);
  
  // Form controls state
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(40);
  const [textX, setTextX] = useState(0);
  const [textY, setTextY] = useState(50);
  const [textColor, setTextColor] = useState('#ffffff');
  
  // Drag state
  const dragStateRef = useRef<DragState>({
    isDragging: false,
    dragType: null,
    dragCorner: null,
    dragStartX: 0,
    dragStartY: 0,
    dragStartElementX: 0,
    dragStartElementY: 0,
    dragStartFontSize: 0,
    dragAnchorX: 0,
    dragAnchorY: 0,
    dragStartDistance: 0,
  });
  
  const [templates, setTemplates] = useState<Template[]>([
    { name: 'Meme Template 1', url: '/assets/meme1.jpg' },
    { name: 'Meme Template 2', url: '/assets/meme2.jpeg' },
    { name: 'Meme Template 3', url: '/assets/meme3.png' },
    { name: 'Meme Template 4', url: '/assets/meme4.png' },
  ]);
  
  const selectionColor = '#ff6b6b';
  const cornerDotRadius = 6;
  const deleteButtonRadius = 8;
  const deleteButtonOffset = 18;
  
  const getCanvasCoordinates = useCallback((e: React.MouseEvent<HTMLCanvasElement> | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const clientX = e.clientX;
    const clientY = e.clientY;
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);
  
  const getTextDimensions = useCallback((text: string, fontSize: number, ctx: CanvasRenderingContext2D) => {
    ctx.font = `${fontSize}px Impact, Arial, sans-serif`;
    const lines = (text || '').split('\n');
    const lineHeight = fontSize * 1.2;
    
    let maxWidth = 0;
    lines.forEach((line) => {
      const metrics = ctx.measureText(line);
      maxWidth = Math.max(maxWidth, metrics.width);
    });
    
    return {
      width: maxWidth,
      height: lines.length * lineHeight,
    };
  }, []);
  
  const getTextBounds = useCallback((element: TextElement, ctx: CanvasRenderingContext2D) => {
    const dims = getTextDimensions(element.text, element.fontSize, ctx);
    return {
      x: element.x,
      y: element.y,
      width: dims.width,
      height: dims.height,
    };
  }, [getTextDimensions]);
  
  const isPointInCircle = useCallback((px: number, py: number, cx: number, cy: number, r: number) => {
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= r * r;
  }, []);
  
  const getSelectionControls = useCallback((element: TextElement, ctx: CanvasRenderingContext2D) => {
    const b = getTextBounds(element, ctx);
    const r = cornerDotRadius;
    
    const corners = {
      topLeft: { x: b.x, y: b.y },
      topRight: { x: b.x + b.width, y: b.y },
      bottomLeft: { x: b.x, y: b.y + b.height },
      bottomRight: { x: b.x + b.width, y: b.y + b.height },
    };
    
    const deleteBtn = {
      x: corners.topRight.x + deleteButtonOffset,
      y: corners.topRight.y - deleteButtonOffset,
      r: deleteButtonRadius,
    };
    
    return { bounds: b, corners, cornerRadius: r, deleteBtn };
  }, [getTextBounds]);
  
  const getCornerCursor = useCallback((cornerName: string) => {
    if (cornerName === 'topLeft' || cornerName === 'bottomRight') return 'nwse-resize';
    return 'nesw-resize';
  }, []);
  
  const findTopmostTextIndexAtPoint = useCallback((x: number, y: number, ctx: CanvasRenderingContext2D) => {
    for (let i = textElements.length - 1; i >= 0; i--) {
      const el = textElements[i];
      const b = getTextBounds(el, ctx);
      const padding = 12;
      if (
        x >= b.x - padding &&
        x <= b.x + b.width + padding &&
        y >= b.y - padding &&
        y <= b.y + b.height + padding
      ) {
        return i;
      }
    }
    return -1;
  }, [textElements, getTextBounds]);
  
  const drawText = useCallback((element: TextElement, isSelected: boolean, ctx: CanvasRenderingContext2D) => {
    ctx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    
    const lines = element.text.split('\n');
    const lineHeight = element.fontSize * 1.2;
    
    let maxWidth = 0;
    let totalHeight = 0;
    
    lines.forEach((line) => {
      const metrics = ctx.measureText(line);
      maxWidth = Math.max(maxWidth, metrics.width);
    });
    totalHeight = lines.length * lineHeight;
    
    ctx.strokeStyle = 'black';
    ctx.lineWidth = Math.max(6, element.fontSize / 8);
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    
    lines.forEach((line, index) => {
      const y = element.y + index * lineHeight;
      ctx.strokeText(line, element.x, y);
      ctx.fillStyle = element.color || '#ffffff';
      ctx.fillText(line, element.x, y);
    });
    
    if (isSelected) {
      ctx.strokeStyle = selectionColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(element.x - 5, element.y - 5, maxWidth + 10, totalHeight + 10);
      ctx.setLineDash([]);
      
      drawSelectionControls(element, ctx);
    }
  }, []);
  
  const drawSelectionControls = useCallback((element: TextElement, ctx: CanvasRenderingContext2D) => {
    const controls = getSelectionControls(element, ctx);
    const r = controls.cornerRadius;
    
    ctx.save();
    
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = selectionColor;
    ctx.lineWidth = 2;
    
    Object.values(controls.corners).forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    
    ctx.fillStyle = selectionColor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.arc(controls.deleteBtn.x, controls.deleteBtn.y, controls.deleteBtn.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    const xSize = controls.deleteBtn.r * 0.9;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(controls.deleteBtn.x - xSize / 2, controls.deleteBtn.y - xSize / 2);
    ctx.lineTo(controls.deleteBtn.x + xSize / 2, controls.deleteBtn.y + xSize / 2);
    ctx.moveTo(controls.deleteBtn.x - xSize / 2, controls.deleteBtn.y + xSize / 2);
    ctx.lineTo(controls.deleteBtn.x + xSize / 2, controls.deleteBtn.y - xSize / 2);
    ctx.stroke();
    
    ctx.restore();
  }, [getSelectionControls]);
  
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentImage) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(currentImage, 0, 0);
    
    textElements.forEach((element, index) => {
      drawText(element, index === selectedTextIndex, ctx);
    });
  }, [currentImage, textElements, selectedTextIndex, drawText]);
  
  useEffect(() => {
    render();
  }, [render]);
  
  const selectTemplate = useCallback((index: number) => {
    const template = templates[index];
    setSelectedTemplateIndex(index);
    
    const img = document.createElement('img');
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      setCurrentImage(img);
      canvas.width = img.width;
      canvas.height = img.height;
      
      if (img.width > 0) {
        setTextX(0);
        setTextY(50);
      }
      
      render();
    };
    
    img.onerror = () => {
      alert('Failed to load template image. Please try another template.');
    };
    
    img.src = template.url;
  }, [templates, render]);
  
  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.match('image.*')) {
      alert('Please select an image file!');
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB!');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      const newTemplate: Template = {
        name: file.name,
        url: imageUrl,
        isUploaded: true,
      };
      
      setTemplates((prev) => [...prev, newTemplate]);
      selectTemplate(templates.length);
    };
    
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [templates.length, selectTemplate]);
  
  const addText = useCallback(() => {
    const text = textInput.trim();
    
    if (!text) {
      alert('Please enter some text!');
      return;
    }
    
    if (!currentImage) {
      alert('Please select a template first!');
      return;
    }
    
    const textElement: TextElement = {
      text,
      x: textX,
      y: textY,
      fontSize,
      color: textColor,
    };
    
    setTextElements((prev) => [...prev, textElement]);
    setSelectedTextIndex(-1);
    setTextInput('');
    render();
  }, [textInput, currentImage, textX, textY, fontSize, textColor, render]);
  
  const selectTextElement = useCallback((index: number) => {
    setSelectedTextIndex(index);
    
    if (index >= 0 && index < textElements.length) {
      const element = textElements[index];
      setTextInput(element.text);
      setFontSize(element.fontSize);
      setTextColor(element.color || '#ffffff');
      setTextX(element.x);
      setTextY(element.y);
    }
    
    render();
  }, [textElements, render]);
  
  const deleteTextElement = useCallback((index: number) => {
    setTextElements((prev) => {
      const newElements = prev.filter((_, i) => i !== index);
      return newElements;
    });
    
    if (selectedTextIndex === index) {
      setSelectedTextIndex(-1);
      setTextInput('');
    } else if (selectedTextIndex > index) {
      setSelectedTextIndex(selectedTextIndex - 1);
    }
    
    render();
  }, [selectedTextIndex, render]);
  
  const updateCursor = useCallback((e: MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas || selectedTextIndex < 0) {
      if (canvas) canvas.style.cursor = 'default';
      return;
    }
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { x, y } = getCanvasCoordinates(e);
    const el = textElements[selectedTextIndex];
    const controls = getSelectionControls(el, ctx);
    
    if (isPointInCircle(x, y, controls.deleteBtn.x, controls.deleteBtn.y, controls.deleteBtn.r + 4)) {
      canvas.style.cursor = 'pointer';
      return;
    }
    
    for (const [cornerName, pt] of Object.entries(controls.corners)) {
      if (isPointInCircle(x, y, pt.x, pt.y, controls.cornerRadius + 4)) {
        canvas.style.cursor = getCornerCursor(cornerName);
        return;
      }
    }
    
    const padding = 10;
    if (
      x >= controls.bounds.x - padding &&
      x <= controls.bounds.x + controls.bounds.width + padding &&
      y >= controls.bounds.y - padding &&
      y <= controls.bounds.y + controls.bounds.height + padding
    ) {
      canvas.style.cursor = 'move';
      return;
    }
    
    canvas.style.cursor = 'default';
  }, [selectedTextIndex, textElements, getCanvasCoordinates, getSelectionControls, isPointInCircle, getCornerCursor]);
  
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentImage) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    
    const { x, y } = getCanvasCoordinates(e);
    
    if (selectedTextIndex >= 0) {
      const el = textElements[selectedTextIndex];
      const controls = getSelectionControls(el, ctx);
      
      if (isPointInCircle(x, y, controls.deleteBtn.x, controls.deleteBtn.y, controls.deleteBtn.r + 4)) {
        deleteTextElement(selectedTextIndex);
        return;
      }
      
      for (const [cornerName, pt] of Object.entries(controls.corners)) {
        if (isPointInCircle(x, y, pt.x, pt.y, controls.cornerRadius + 4)) {
          dragStateRef.current.isDragging = true;
          dragStateRef.current.dragType = 'resize';
          dragStateRef.current.dragCorner = cornerName as any;
          dragStateRef.current.dragStartFontSize = el.fontSize;
          
          const opposite: Record<string, string> = {
            topLeft: 'bottomRight',
            topRight: 'bottomLeft',
            bottomLeft: 'topRight',
            bottomRight: 'topLeft',
          };
          dragStateRef.current.dragAnchorX = controls.corners[opposite[cornerName] as keyof typeof controls.corners].x;
          dragStateRef.current.dragAnchorY = controls.corners[opposite[cornerName] as keyof typeof controls.corners].y;
          
          dragStateRef.current.dragStartDistance = Math.max(
            1,
            Math.sqrt(Math.pow(pt.x - dragStateRef.current.dragAnchorX, 2) + Math.pow(pt.y - dragStateRef.current.dragAnchorY, 2))
          );
          
          e.preventDefault();
          return;
        }
      }
      
      const padding = 10;
      if (
        x >= controls.bounds.x - padding &&
        x <= controls.bounds.x + controls.bounds.width + padding &&
        y >= controls.bounds.y - padding &&
        y <= controls.bounds.y + controls.bounds.height + padding
      ) {
        dragStateRef.current.isDragging = true;
        dragStateRef.current.dragType = 'move';
        dragStateRef.current.dragStartX = x;
        dragStateRef.current.dragStartY = y;
        dragStateRef.current.dragStartElementX = el.x;
        dragStateRef.current.dragStartElementY = el.y;
        e.preventDefault();
        return;
      }
    }
    
    const hitIndex = findTopmostTextIndexAtPoint(x, y, ctx);
    if (hitIndex >= 0) {
      selectTextElement(hitIndex);
    } else {
      setSelectedTextIndex(-1);
      render();
    }
  }, [currentImage, selectedTextIndex, textElements, getCanvasCoordinates, getSelectionControls, isPointInCircle, deleteTextElement, findTopmostTextIndexAtPoint, selectTextElement, render]);
  
  const handleCanvasMouseMove = useCallback((e: MouseEvent) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !dragStateRef.current.isDragging || selectedTextIndex < 0) {
      if (!dragStateRef.current.isDragging) {
        updateCursor(e);
      }
      return;
    }
    
    const { x, y } = getCanvasCoordinates(e);
    const el = textElements[selectedTextIndex];
    
    if (dragStateRef.current.dragType === 'move') {
      const dx = x - dragStateRef.current.dragStartX;
      const dy = y - dragStateRef.current.dragStartY;
      
      const newX = dragStateRef.current.dragStartElementX + dx;
      const newY = dragStateRef.current.dragStartElementY + dy;
      
      setTextElements((prev) => {
        const newElements = [...prev];
        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], x: newX, y: newY };
        return newElements;
      });
      
      setTextX(Math.round(newX));
      setTextY(Math.round(newY));
      render();
      return;
    }
    
    if (dragStateRef.current.dragType === 'resize' && dragStateRef.current.dragCorner) {
      const currentDistance = Math.max(
        1,
        Math.sqrt(Math.pow(x - dragStateRef.current.dragAnchorX, 2) + Math.pow(y - dragStateRef.current.dragAnchorY, 2))
      );
      
      const scale = currentDistance / dragStateRef.current.dragStartDistance;
      const newFontSize = Math.max(10, Math.min(150, dragStateRef.current.dragStartFontSize * scale));
      const newDims = getTextDimensions(el.text, newFontSize, ctx);
      
      let newX = el.x;
      let newY = el.y;
      
      if (dragStateRef.current.dragCorner === 'topLeft') {
        newX = dragStateRef.current.dragAnchorX - newDims.width;
        newY = dragStateRef.current.dragAnchorY - newDims.height;
      } else if (dragStateRef.current.dragCorner === 'topRight') {
        newX = dragStateRef.current.dragAnchorX;
        newY = dragStateRef.current.dragAnchorY - newDims.height;
      } else if (dragStateRef.current.dragCorner === 'bottomLeft') {
        newX = dragStateRef.current.dragAnchorX - newDims.width;
        newY = dragStateRef.current.dragAnchorY;
      } else if (dragStateRef.current.dragCorner === 'bottomRight') {
        newX = dragStateRef.current.dragAnchorX;
        newY = dragStateRef.current.dragAnchorY;
      }
      
      setTextElements((prev) => {
        const newElements = [...prev];
        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], fontSize: newFontSize, x: newX, y: newY };
        return newElements;
      });
      
      setFontSize(newFontSize);
      setTextX(Math.round(newX));
      setTextY(Math.round(newY));
      render();
    }
  }, [selectedTextIndex, textElements, getCanvasCoordinates, getTextDimensions, updateCursor, render]);
  
  const handleCanvasMouseUp = useCallback(() => {
    dragStateRef.current.isDragging = false;
    dragStateRef.current.dragType = null;
    dragStateRef.current.dragCorner = null;
  }, []);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const handleMouseMove = (e: MouseEvent) => handleCanvasMouseMove(e);
    const handleMouseUp = () => handleCanvasMouseUp();
    const handleMouseLeave = () => {
      handleCanvasMouseUp();
      canvas.style.cursor = 'default';
    };
    
    canvas.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    
    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleCanvasMouseMove, handleCanvasMouseUp]);
  
  const downloadMeme = useCallback(() => {
    if (!currentImage || textElements.length === 0) {
      alert('Please add some text to your meme first!');
      return;
    }
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const downloadCanvas = document.createElement('canvas');
    downloadCanvas.width = canvas.width;
    downloadCanvas.height = canvas.height;
    const downloadCtx = downloadCanvas.getContext('2d');
    if (!downloadCtx) return;
    
    downloadCtx.drawImage(currentImage, 0, 0);
    
    textElements.forEach((element) => {
      downloadCtx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
      downloadCtx.textAlign = 'left';
      downloadCtx.textBaseline = 'top';
      
      downloadCtx.strokeStyle = 'black';
      downloadCtx.lineWidth = Math.max(6, element.fontSize / 8);
      downloadCtx.lineJoin = 'round';
      downloadCtx.miterLimit = 2;
      
      const lines = element.text.split('\n');
      const lineHeight = element.fontSize * 1.2;
      
      lines.forEach((line, index) => {
        const y = element.y + index * lineHeight;
        downloadCtx.strokeText(line, element.x, y);
        downloadCtx.fillStyle = element.color || '#ffffff';
        downloadCtx.fillText(line, element.x, y);
      });
    });
    
    downloadCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meme-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [currentImage, textElements]);
  
  const getMemeAsBase64 = useCallback((): string | null => {
    if (!currentImage || textElements.length === 0) return null;
    
    const canvas = canvasRef.current;
    if (!canvas) return null;
    
    const downloadCanvas = document.createElement('canvas');
    downloadCanvas.width = canvas.width;
    downloadCanvas.height = canvas.height;
    const downloadCtx = downloadCanvas.getContext('2d');
    if (!downloadCtx) return null;
    
    downloadCtx.drawImage(currentImage, 0, 0);
    
    textElements.forEach((element) => {
      downloadCtx.font = `${element.fontSize}px Impact, Arial, sans-serif`;
      downloadCtx.textAlign = 'left';
      downloadCtx.textBaseline = 'top';
      
      downloadCtx.strokeStyle = 'black';
      downloadCtx.lineWidth = Math.max(6, element.fontSize / 8);
      downloadCtx.lineJoin = 'round';
      downloadCtx.miterLimit = 2;
      
      const lines = element.text.split('\n');
      const lineHeight = element.fontSize * 1.2;
      
      lines.forEach((line, index) => {
        const y = element.y + index * lineHeight;
        downloadCtx.strokeText(line, element.x, y);
        downloadCtx.fillStyle = element.color || '#ffffff';
        downloadCtx.fillText(line, element.x, y);
      });
    });
    
    return downloadCanvas.toDataURL('image/png');
  }, [currentImage, textElements]);
  
  const postMeme = useCallback(async () => {
    if (!user) {
      alert('Please sign in to post memes');
      router.push('/auth');
      return;
    }
    
    if (!currentImage || textElements.length === 0) {
      alert('Please add some text to your meme first!');
      return;
    }
    
    setIsPosting(true);
    
    try {
      const imageData = getMemeAsBase64();
      if (!imageData) {
        throw new Error('Failed to generate image');
      }
      
      // Generate a unique ID for the new meme
      const memeId = crypto.randomUUID();
      await db.transact(
        tx.memes[memeId].update({
          imageData,
          authorId: user.id,
          createdAt: Date.now(),
        })
      );
      
      alert('Meme posted successfully!');
      router.push('/');
    } catch (error: any) {
      alert(`Failed to post meme: ${error.message}`);
    } finally {
      setIsPosting(false);
    }
  }, [user, currentImage, textElements, getMemeAsBase64, router]);
  
  return (
    <div className="app-wrapper">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">Meme Generator</h1>
          <p className="app-subtitle">Create hilarious memes in seconds</p>
        </div>
      </header>

      <div className="app-container">
        <aside className="sidebar">
          <div className="sidebar-card">
            <h2 className="section-title">Templates</h2>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <button
              className="btn btn-upload"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload Image
            </button>
            <div className="gallery">
              {templates.map((template, index) => (
                <div
                  key={index}
                  className={`gallery-item ${selectedTemplateIndex === index ? 'selected' : ''}`}
                  onClick={() => selectTemplate(index)}
                >
                  <img
                    src={template.url}
                    alt={template.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ETemplate%3C/text%3E%3C/svg%3E';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main className="editor-main">
          <div className="canvas-card">
            <div className="canvas-container">
              <canvas
                ref={canvasRef}
                id="memeCanvas"
                className={currentImage ? 'active' : ''}
                onMouseDown={handleCanvasMouseDown}
              />
              {!currentImage && (
                <div className="canvas-placeholder">
                  <div className="placeholder-content">
                    <p className="placeholder-text">Select a template to start creating your meme!</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="controls-card">
            <h2 className="section-title">Text Editor</h2>
            
            <div className="controls-grid">
              <div className="control-group">
                <label htmlFor="textInput" className="control-label">
                  <span className="label-text">Text Content</span>
                </label>
                <textarea
                  id="textInput"
                  className="control-input control-textarea"
                  placeholder="Enter your meme text"
                  rows={3}
                  value={textInput}
                  onChange={(e) => {
                    setTextInput(e.target.value);
                    if (selectedTextIndex >= 0) {
                      setTextElements((prev) => {
                        const newElements = [...prev];
                        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], text: e.target.value };
                        return newElements;
                      });
                      render();
                    }
                  }}
                />
              </div>

              <div className="control-group">
                <label htmlFor="fontSize" className="control-label">
                  <span className="label-text">Font Size</span>
                  <span className="label-value">{fontSize}px</span>
                </label>
                <input
                  type="range"
                  id="fontSize"
                  className="control-slider"
                  min="10"
                  max="150"
                  value={fontSize}
                  onChange={(e) => {
                    const newSize = parseInt(e.target.value);
                    setFontSize(newSize);
                    if (selectedTextIndex >= 0) {
                      setTextElements((prev) => {
                        const newElements = [...prev];
                        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], fontSize: newSize };
                        return newElements;
                      });
                      render();
                    }
                  }}
                />
              </div>

              <div className="control-group">
                <label htmlFor="textColor" className="control-label">
                  <span className="label-text">Text Color</span>
                </label>
                <div className="color-picker-wrapper">
                  <input
                    type="color"
                    id="textColor"
                    className="control-color"
                    value={textColor}
                    onChange={(e) => {
                      setTextColor(e.target.value);
                      if (selectedTextIndex >= 0) {
                        setTextElements((prev) => {
                          const newElements = [...prev];
                          newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], color: e.target.value };
                          return newElements;
                        });
                        render();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="textX" className="control-label">
                  <span className="label-text">Horizontal Position</span>
                  <span className="label-value">{textX}px</span>
                </label>
                <input
                  type="range"
                  id="textX"
                  className="control-slider"
                  min="0"
                  max={currentImage?.width || 800}
                  value={textX}
                  onChange={(e) => {
                    const newX = parseInt(e.target.value);
                    setTextX(newX);
                    if (selectedTextIndex >= 0) {
                      setTextElements((prev) => {
                        const newElements = [...prev];
                        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], x: newX };
                        return newElements;
                      });
                      render();
                    }
                  }}
                />
              </div>

              <div className="control-group">
                <label htmlFor="textY" className="control-label">
                  <span className="label-text">Vertical Position</span>
                  <span className="label-value">{textY}px</span>
                </label>
                <input
                  type="range"
                  id="textY"
                  className="control-slider"
                  min="0"
                  max={currentImage?.height || 600}
                  value={textY}
                  onChange={(e) => {
                    const newY = parseInt(e.target.value);
                    setTextY(newY);
                    if (selectedTextIndex >= 0) {
                      setTextElements((prev) => {
                        const newElements = [...prev];
                        newElements[selectedTextIndex] = { ...newElements[selectedTextIndex], y: newY };
                        return newElements;
                      });
                      render();
                    }
                  }}
                />
              </div>
            </div>

            <button id="addTextBtn" className="btn btn-primary" onClick={addText}>
              Add Text
            </button>

            <div className="text-elements-section">
              <h3 className="subsection-title">Active Text Elements</h3>
              <div className="text-elements-container">
                <ul id="textElementsList" className="text-elements-list">
                  {textElements.length === 0 ? (
                    <li className="empty-message">No text added yet</li>
                  ) : (
                    textElements.map((element, index) => (
                      <li
                        key={index}
                        className={index === selectedTextIndex ? 'selected' : ''}
                      >
                        <span className="text-element-content">{element.text || '(empty)'}</span>
                        <div className="text-element-actions">
                          <button
                            className="btn-small btn-edit"
                            onClick={() => selectTextElement(index)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-small btn-delete"
                            onClick={() => deleteTextElement(index)}
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            <button
              id="downloadBtn"
              className="btn btn-download"
              disabled={!currentImage || textElements.length === 0}
              onClick={downloadMeme}
            >
              Download Meme
            </button>
            <button
              id="postBtn"
              className="btn btn-primary"
              disabled={!currentImage || textElements.length === 0 || isPosting}
              onClick={postMeme}
            >
              {isPosting ? 'Posting...' : 'Post Meme'}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}

export { MemeGenerator };
export type { TextElement };

