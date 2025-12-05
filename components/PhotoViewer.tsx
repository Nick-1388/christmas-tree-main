import React from 'react';

interface PhotoViewerProps {
    photoUrl: string | null;
    onClose: () => void;
}

export const PhotoViewer: React.FC<PhotoViewerProps> = ({ photoUrl, onClose }) => {
    if (!photoUrl) return null;

    // Close on ESC key
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
        >
            {/* Close button */}
            <button
                onClick={onClose}
                className="absolute top-8 right-8 w-12 h-12 flex items-center justify-center text-[#D4AF37] hover:text-white border-2 border-[#D4AF37] hover:border-white rounded-full transition-all duration-300 hover:rotate-90 pointer-events-auto"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            {/* Photo container */}
            <div
                className="relative max-w-[90vw] max-h-[90vh] pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Polaroid frame */}
                <div className="bg-white p-4 pb-16 shadow-2xl animate-scale-in">
                    <img
                        src={photoUrl}
                        alt="Photo"
                        className="max-w-full max-h-[70vh] object-contain"
                    />
                    <div className="absolute bottom-0 left-0 right-0 h-16 flex items-center justify-center">
                        <p className="text-gray-800 font-handwriting text-5xl">
                            {decodeURIComponent(photoUrl.split('/').pop()?.replace(/\.[^/.]+$/, "") || "")}
                        </p>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scale-in {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
      `}</style>
        </div>
    );
};
