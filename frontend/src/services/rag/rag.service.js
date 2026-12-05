import { apiClient } from "../core/api.client.js";

/** Normalize the API's { success, data } envelope without assuming its shape. */
function unwrap(response) {
  return response?.data?.data ?? response?.data ?? null;
}

export async function listDocuments() {
  const response = await apiClient.get("/api/rag/documents");
  const data = unwrap(response);
  return Array.isArray(data) ? data : (data?.documents ?? []);
}

export async function uploadPdf(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post("/api/rag/documents", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
  });
  return unwrap(response);
}

export async function deleteDocument(documentId) {
  const response = await apiClient.delete(`/api/rag/documents/${documentId}`);
  return unwrap(response);
}

export async function searchInDocument(documentId, query, k = 5) {
  const response = await apiClient.get(
    `/api/rag/documents/${documentId}/search`,
    { params: { query, k } },
  );
  return unwrap(response);
}

export async function queryDocument(documentId, query) {
  const response = await apiClient.post(
    `/api/rag/documents/${documentId}/query`,
    { query },
  );
  return unwrap(response);
}

export async function fetchPdfObjectUrl(documentId) {
  const response = await apiClient.get(
    `/api/rag/documents/${documentId}/file`,
    { responseType: "blob" },
  );
  return URL.createObjectURL(response.data);
}

export const ragService = {
  listDocuments,
  uploadPdf,
  deleteDocument,
  searchInDocument,
  queryDocument,
  fetchPdfObjectUrl,
};
