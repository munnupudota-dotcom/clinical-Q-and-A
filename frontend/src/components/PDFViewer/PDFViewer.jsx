// src/components/PDFViewer/PDFViewer.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { 
  FaChevronLeft, 
  FaChevronRight, 
  FaSearch, 
  FaDownload,
  FaExpand,
  FaCompress,
  FaSpinner
} from 'react-icons/fa';
import styles from './PDFViewer.module.css';

// Set worker for PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const PDFViewer = ({ file, onPageChange, highlightText, initialPage = 1 }) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(initialPage);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const viewerRef = useRef(null);

  useEffect(() => {
    setPageNumber(initialPage);
  }, [initialPage]);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setIsLoading(false);
    if (onPageChange) onPageChange(initialPage);
  };

  const onDocumentLoadError = (error) => {
    setError('Failed to load PDF');
    setIsLoading(false);
    console.error('PDF load error:', error);
  };

  const goToPage = (page) => {
    const newPage = Math.min(Math.max(page, 1), numPages || 1);
    setPageNumber(newPage);
    if (onPageChange) onPageChange(newPage);
  };

  const handleSearch = (text) => {
    setSearchTerm(text);
    // Search implementation would need full PDF text extraction
    // This is a simplified version
    if (text.trim()) {
      // Simulate search results
      setSearchResults([1, 2, 3]);
      setCurrentSearchIndex(0);
    } else {
      setSearchResults([]);
      setCurrentSearchIndex(-1);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const zoomIn = () => setScale(prev => Math.min(prev + 0.1, 2));
  const zoomOut = () => setScale(prev => Math.max(prev - 0.1, 0.5));
  const resetZoom = () => setScale(1);

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={`${styles.pdfViewer} ${isFullscreen ? styles.fullscreen : ''}`} ref={viewerRef}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <button 
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className={styles.toolButton}
          >
            <FaChevronLeft />
          </button>
          <span className={styles.pageInfo}>
            Page {pageNumber} of {numPages || '...'}
          </span>
          <button 
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            className={styles.toolButton}
          >
            <FaChevronRight />
          </button>
          <input
            type="number"
            min={1}
            max={numPages || 1}
            value={pageNumber}
            onChange={(e) => goToPage(parseInt(e.target.value) || 1)}
            className={styles.pageInput}
          />
        </div>

        <div className={styles.toolbarCenter}>
          <div className={styles.searchWrapper}>
            <FaSearch className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search in document..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className={styles.searchInput}
            />
            {searchResults.length > 0 && (
              <span className={styles.searchResults}>
                {currentSearchIndex + 1}/{searchResults.length}
              </span>
            )}
          </div>
        </div>

        <div className={styles.toolbarRight}>
          <button onClick={zoomOut} className={styles.toolButton}>
            -
          </button>
          <span className={styles.zoomInfo}>{Math.round(scale * 100)}%</span>
          <button onClick={zoomIn} className={styles.toolButton}>
            +
          </button>
          <button onClick={resetZoom} className={styles.toolButton}>
            Fit
          </button>
          <button onClick={toggleFullscreen} className={styles.toolButton}>
            {isFullscreen ? <FaCompress /> : <FaExpand />}
          </button>
          <button className={styles.toolButton}>
            <FaDownload />
          </button>
        </div>
      </div>

      <div className={styles.documentContainer}>
        {isLoading && (
          <div className={styles.loading}>
            <FaSpinner className={styles.spinner} />
            <p>Loading PDF...</p>
          </div>
        )}
        
        <Document
          file={file}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={<div className={styles.documentLoading}>Loading...</div>}
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            className={styles.page}
            loading={<div className={styles.pageLoading}>Loading page...</div>}
          />
        </Document>
      </div>

      <div className={styles.footer}>
        <span className={styles.fileInfo}>
          {file?.name || 'Document'}
        </span>
        {highlightText && (
          <span className={styles.highlightInfo}>
            Highlight: {highlightText}
          </span>
        )}
      </div>
    </div>
  );
};

export default PDFViewer;