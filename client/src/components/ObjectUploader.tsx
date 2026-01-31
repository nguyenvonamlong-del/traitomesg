import { useState, useCallback } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import type { UppyFile, UploadResult } from "@uppy/core";
import DashboardModal from "@uppy/react/dashboard-modal";
import "@uppy/core/css/style.min.css";
import "@uppy/dashboard/css/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import imageCompression from "browser-image-compression";
import { Button } from "@/components/ui/button";

const IMAGE_COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  fileType: "image/jpeg" as const,
  initialQuality: 0.8,
};

const VIDEO_MAX_SIZE_MB = 50;

interface UploadResponse {
  method: "PUT";
  url: string;
  headers?: Record<string, string>;
  objectPath?: string;
}

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  /**
   * Function to get upload parameters for each file.
   * IMPORTANT: This receives the file object - use file.name, file.size, file.type
   * to request per-file presigned URLs from your backend.
   * Returns method, url, headers, and optionally objectPath for file retrieval.
   */
  onGetUploadParameters: (
    file: UppyFile<Record<string, unknown>, Record<string, unknown>>
  ) => Promise<UploadResponse>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>,
    filePathMap: Map<string, string>
  ) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 *
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - File selection
 *   - File preview
 *   - Upload progress tracking
 *   - Upload status display
 *
 * The component uses Uppy v5 under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 *
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters for each file.
 *   Receives the UppyFile object with file.name, file.size, file.type properties.
 *   Use these to request per-file presigned URLs from your backend. Returns method,
 *   url, and optional headers for the upload request.
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state and set object ACL
 *   policies.
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 52428800, // 50MB default (videos can be larger)
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [filePathMap] = useState(() => new Map<string, string>());
  
  const compressFile = useCallback(async (file: File): Promise<File> => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (isImage) {
      try {
        console.log(`Compressing image: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
        const compressedFile = await imageCompression(file, IMAGE_COMPRESSION_OPTIONS);
        console.log(`Compressed to: ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB`);
        return compressedFile;
      } catch (error) {
        console.error('Image compression failed:', error);
        return file;
      }
    }
    
    if (isVideo) {
      const videoSizeMB = file.size / 1024 / 1024;
      if (videoSizeMB > VIDEO_MAX_SIZE_MB) {
        console.warn(`Video file ${file.name} is ${videoSizeMB.toFixed(2)}MB, exceeds ${VIDEO_MAX_SIZE_MB}MB limit`);
      }
    }
    
    return file;
  }, []);
  
  const [uppy] = useState(() => {
    const uppyInstance = new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: async (file) => {
          const response = await onGetUploadParameters(file);
          if (response.objectPath) {
            filePathMap.set(file.id, response.objectPath);
          }
          return {
            method: response.method,
            url: response.url,
            headers: response.headers,
          };
        },
      })
      .on("complete", (result) => {
        onComplete?.(result, filePathMap);
      });
      
    uppyInstance.on('file-added', async (file) => {
      if (file.data instanceof File) {
        const compressedFile = await compressFile(file.data);
        if (compressedFile !== file.data) {
          uppyInstance.setFileState(file.id, {
            data: compressedFile,
            size: compressedFile.size,
            type: compressedFile.type,
          });
        }
      }
    });
    
    return uppyInstance;
  });

  return (
    <div>
      <Button type="button" onClick={() => setShowModal(true)} className={buttonClassName}>
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}

