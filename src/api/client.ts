/**
 * Base fetch wrapper for all Cadence API requests.
 * Sends credentials (signed HttpOnly cookie) and X-Requested-With CSRF header.
 */

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE = import.meta.env.VITE_API_URL || '';

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'cadence');

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers, credentials: 'include' });
  } catch {
    throw new ApiError(
      'Unable to reach the Cadence server. Please verify the backend is running.',
      'NETWORK_ERROR',
      0
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errorObj = (payload as { error?: { message?: string; code?: string } } | null)?.error;
    throw new ApiError(
      errorObj?.message || `Request failed (${response.status})`,
      errorObj?.code || 'HTTP_ERROR',
      response.status
    );
  }

  return (payload as { data: T }).data;
}

/**
 * Helper for multipart uploads that reports byte-level upload progress via XHR.
 */
export function apiUploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'cadence');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let payload: unknown = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((payload as { data: T }).data);
        return;
      }

      const errorObj = (payload as { error?: { message?: string; code?: string } } | null)?.error;
      reject(
        new ApiError(
          errorObj?.message || `Upload failed (${xhr.status})`,
          errorObj?.code || 'UPLOAD_ERROR',
          xhr.status
        )
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          'Network error while uploading files. Please check your connection and try again.',
          'NETWORK_ERROR',
          0
        )
      );
    };

    xhr.send(formData);
  });
}
