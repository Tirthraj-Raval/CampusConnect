const { BlobServiceClient } = require('@azure/storage-blob');
const { required } = require('../../config/environment');
let container;
function getContainer() {
  if (!container) container = BlobServiceClient.fromConnectionString(required('AZURE_STORAGE_CONNECTION_STRING'))
    .getContainerClient(required('AZURE_STORAGE_CONTAINER'));
  return container;
}
function validKey(key) {
  if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(key) || key.split('/').some(p => p === '..' || p === '.')) throw new Error('Invalid blob key');
  return key;
}
async function initializeStorage() {
  const client = getContainer();
  // Production containers are provisioned explicitly; never change their access policy.
  if (process.env.NODE_ENV !== 'production') await client.createIfNotExists();
  await client.getProperties();
}
async function uploadBuffer(key, buffer, contentType) {
  const blob = getContainer().getBlockBlobClient(validKey(key));
  await blob.uploadData(buffer, { blobHTTPHeaders: { blobContentType: contentType } });
  return key;
}
async function download(key) { return getContainer().getBlobClient(validKey(key)).download(); }
async function remove(key) { await getContainer().getBlobClient(validKey(key)).deleteIfExists(); }
module.exports = { initializeStorage, uploadBuffer, download, remove, validKey };
