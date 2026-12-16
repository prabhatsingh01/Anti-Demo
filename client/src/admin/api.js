export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const res = await fetch(path, {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers: isFormData
      ? headers
      : {
          'Content-Type': 'application/json',
          ...headers
        },
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export async function uploadImages(fileList, category = 'project') {
  const formData = new FormData();
  formData.append('category', category);
  for (const file of fileList) {
    formData.append('files', file);
  }
  return apiRequest('/api/admin/upload/image', {
    method: 'POST',
    body: formData
  });
}

export async function uploadResumePdf(file) {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest('/api/admin/upload/resume', {
    method: 'POST',
    body: formData
  });
}
