// Reserve room for form fields and multipart headers above the compressed photos.
export const maxPhotos = 3;
export const compressedPhotoBytes = 1024 * 1024;
export const maxPhotoBytesTotal = maxPhotos * compressedPhotoBytes;
export const requestLimit = maxPhotoBytesTotal + 64 * 1024;
