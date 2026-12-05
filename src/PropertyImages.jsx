
import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

function PropertyImages({ property }) {
  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const filesRef = useRef([]);

  // Keep a current reference to previews for unmount cleanup.
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => {
        URL.revokeObjectURL(item.preview);
      });
    };
  }, []);

  async function loadImages() {
    setLoading(true);

    const { data, error: fetchError } = await supabase
      .from('property_images')
      .select('id, image_url, alt_text, display_order')
      .eq('property_id', property.id)
      .order('display_order', { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setImages(data || []);
    }

    setLoading(false);
  }

  async function toggleManager() {
    const next = !expanded;

    setExpanded(next);
    setError('');
    setMessage('');

    if (next) {
      await loadImages();
    }
  }

  function handleFileChange(event) {
    setMessage('');
    setError('');

    const selected = Array.from(event.target.files || []);
    const validFiles = [];
    const rejectedFiles = [];

    selected.forEach((file) => {
      if (
        !ALLOWED_IMAGE_TYPES.includes(file.type) ||
        file.size > MAX_FILE_SIZE
      ) {
        rejectedFiles.push(file.name);
      } else {
        validFiles.push(file);
      }
    });

    if (rejectedFiles.length > 0) {
      setError(
        `${rejectedFiles.length} file(s) rejected. Use JPG, PNG or WebP images up to 10 MB each.`
      );
    }

    setFiles((previous) => [
      ...previous,
      ...validFiles.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      })),
    ]);

    event.target.value = '';
  }

  function removeSelectedFile(index) {
    setFiles((previous) => {
      const selectedItem = previous[index];

      if (selectedItem) {
        URL.revokeObjectURL(selectedItem.preview);
      }

      return previous.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  async function uploadImages() {
    if (!files.length) {
      setError('Please select at least one image.');
      return;
    }

    setUploading(true);
    setError('');
    setMessage('');

    let uploadedCount = 0;
    let failureMessage = '';

    const uploadedPreviews = new Set();

    for (let index = 0; index < files.length; index++) {
      const item = files[index];
      const file = item.file;

      const safeName = file.name.replace(
        /[^a-zA-Z0-9._-]/g,
        '-'
      );

      const path = `${property.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: storageError } = await supabase.storage
        .from('property-images')
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (storageError) {
        failureMessage = `Upload stopped: ${storageError.message}`;
        break;
      }

      const { data: publicData } = supabase.storage
        .from('property-images')
        .getPublicUrl(path);

      const nextOrder =
        images.length +
        uploadedCount;

      const { error: insertError } = await supabase
        .from('property_images')
        .insert({
          property_id: property.id,
          image_url: publicData.publicUrl,
          alt_text: `${property.title} property photograph`,
          display_order: nextOrder,
        });

      if (insertError) {
        await supabase.storage
          .from('property-images')
          .remove([path]);

        failureMessage =
          `Image record could not be saved: ${insertError.message}`;

        break;
      }

      uploadedCount++;
      uploadedPreviews.add(item.preview);
    }

    if (uploadedCount > 0) {
      files.forEach((item) => {
        if (uploadedPreviews.has(item.preview)) {
          URL.revokeObjectURL(item.preview);
        }
      });

      setFiles((previous) =>
        previous.filter(
          (item) => !uploadedPreviews.has(item.preview)
        )
      );

      await loadImages();

      setMessage(
        `${uploadedCount} image(s) uploaded successfully.`
      );
    }

    if (failureMessage) {
      setError(failureMessage);
    } else if (uploadedCount === 0) {
      setError('No images were uploaded.');
    }

    setUploading(false);
  }

  function getStoragePath(imageUrl) {
    const marker = '/property-images/';
    const index = imageUrl.indexOf(marker);

    if (index === -1) return null;

    const encodedPath = imageUrl
      .slice(index + marker.length)
      .split('?')[0];

    try {
      return decodeURIComponent(encodedPath);
    } catch {
      return null;
    }
  }

  async function deleteImage(image) {
    const confirmed = window.confirm(
      'Delete this property photograph permanently?'
    );

    if (!confirmed) return;

    setError('');
    setMessage('');
    setDeletingId(image.id);

    const path = getStoragePath(image.image_url);

    if (!path) {
      setError('Could not identify the image storage path.');
      setDeletingId(null);
      return;
    }

    const { error: storageError } = await supabase.storage
      .from('property-images')
      .remove([path]);

    if (storageError) {
      setError(storageError.message);
      setDeletingId(null);
      return;
    }

    const { error: recordError } = await supabase
      .from('property_images')
      .delete()
      .eq('id', image.id);

    if (recordError) {
      setError(
        `The image file was removed, but its database record could not be deleted: ${recordError.message}`
      );
      setDeletingId(null);
      return;
    }

    setMessage('Image deleted successfully.');
    await loadImages();

    setDeletingId(null);
  }

  async function moveImage(index, direction) {
    const targetIndex = index + direction;

    if (
      targetIndex < 0 ||
      targetIndex >= images.length ||
      updatingOrder
    ) {
      return;
    }

    setError('');
    setMessage('');

    const reordered = [...images];

    [reordered[index], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[index],
    ];

    setImages(reordered);
    setUpdatingOrder(true);

    const results = await Promise.all(
      reordered.map((image, order) =>
        supabase
          .from('property_images')
          .update({ display_order: order })
          .eq('id', image.id)
      )
    );

    const failedUpdate = results.find((result) => result.error);

    if (failedUpdate) {
      await loadImages();
      setError(
        failedUpdate.error.message ||
          'Could not update image order.'
      );
    } else {
      setMessage('Image order updated successfully.');
    }

    setUpdatingOrder(false);
  }

  return (
    <div className="property-image-manager">
      <button
        type="button"
        className="admin-image-toggle"
        onClick={toggleManager}
      >
        {expanded ? 'Hide images' : 'Manage images'}
      </button>

      {expanded && (
        <div className="admin-image-panel">
          <h4>Images — {property.title}</h4>

          <p className="admin-image-help">
            Upload JPG, PNG or WebP photographs. Maximum 10 MB per image.
          </p>

          <label className="admin-upload-label">
            Select photographs
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              disabled={uploading}
            />
          </label>

          {files.length > 0 && (
            <>
              <div className="admin-image-grid">
                {files.map((item, index) => (
                  <div className="admin-image-item" key={item.preview}>
                    <img
                      src={item.preview}
                      alt="Selected upload preview"
                    />

                    <button
                      type="button"
                      onClick={() => removeSelectedFile(index)}
                      disabled={uploading}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="admin-primary-button"
                onClick={uploadImages}
                disabled={uploading}
              >
                {uploading
                  ? 'Uploading...'
                  : `Upload ${files.length} image(s)`}
              </button>
            </>
          )}

          {message && <p className="admin-notice">{message}</p>}
          {error && <p className="admin-error">{error}</p>}

          <h4 className="admin-existing-images-title">
            Uploaded photographs ({images.length})
          </h4>

          {loading ? (
            <p className="admin-image-help">Loading images...</p>
          ) : images.length === 0 ? (
            <p className="admin-image-help">
              No photographs uploaded yet.
            </p>
          ) : (
            <div className="admin-image-grid">
              {images.map((image, index) => (
                <div className="admin-image-item" key={image.id}>
                  <img
                    src={image.image_url}
                    alt={image.alt_text || property.title}
                  />

                  <div className="admin-image-order">
                    <button
                      type="button"
                      onClick={() => moveImage(index, -1)}
                      disabled={index === 0 || updatingOrder}
                      aria-label="Move image up"
                      title="Move image up"
                    >
                      ↑
                    </button>

                    <span>{index + 1}</span>

                    <button
                      type="button"
                      onClick={() => moveImage(index, 1)}
                      disabled={
                        index === images.length - 1 ||
                        updatingOrder
                      }
                      aria-label="Move image down"
                      title="Move image down"
                    >
                      ↓
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteImage(image)}
                    disabled={deletingId === image.id}
                  >
                    {deletingId === image.id
                      ? 'Deleting...'
                      : 'Delete image'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {updatingOrder && (
            <p className="admin-image-help">
              Updating image order...
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default PropertyImages;
