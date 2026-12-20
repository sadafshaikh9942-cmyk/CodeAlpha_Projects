
/* ==========================================
   FRAME 3.2 — PHOTOGRAPHY PLATFORM + EDITOR
   Manual Crop Edition — Fixed
========================================== */

const DB_NAME = "FRAME_STUDIO_DB";
const DB_VERSION = 1;
const STORE = "photos";

let db;
let photos = [];
let activeView = "gallery";
let publicCategory = "all";
let manageFilter = "all";
let lightboxPhotos = [];
let lightboxIndex = 0;
let chart = null;

const $ = id => document.getElementById(id);

const samplePhotos = [
  ["Into the Wild","nature","photo-1470770841072-f978cf4d019e","Landscape"],
  ["Urban Geometry","architecture","photo-1487958449943-2429e8be8625","Architecture"],
  ["Golden Escape","travel","photo-1500530855697-b586d89ba3ee","Travel"],
  ["City After Dark","urban","photo-1519608487953-e999c86e7455","City"],
  ["Ocean Dreams","nature","photo-1518837695005-2083093ee35b","Ocean"],
  ["Concrete Poetry","architecture","photo-1511818966892-d7d671e672a2","Design"],
  ["Mountain Calling","travel","photo-1464822759023-fed622ff2c3b","Mountains"],
  ["Street Stories","urban","photo-1519501025264-65ba15a82390","Street"],
  ["Into the Forest","nature","photo-1448375240586-882707db888b","Forest"],
  ["Modern Lines","architecture","photo-1511818966892-d7d671e672a2","Modern"],
  ["Wander Often","travel","photo-1501785888041-af3ef285b470","Journey"],
  ["Metropolitan","urban","photo-1519608487953-e999c86e7455","Urban"]
];

/* ==========================================
   DATABASE
========================================== */

function openDatabase() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(DB_NAME,DB_VERSION);

    request.onupgradeneeded = event => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE,{
          keyPath:"id",
          autoIncrement:true
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function databaseTransaction(mode) {
  return db.transaction(STORE,mode).objectStore(STORE);
}

function getAllPhotos() {
  return new Promise((resolve,reject) => {
    const request = databaseTransaction("readonly").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function addPhoto(photo) {
  return new Promise((resolve,reject) => {
    const request = databaseTransaction("readwrite").add(photo);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function updatePhoto(photo) {
  return new Promise((resolve,reject) => {
    const request = databaseTransaction("readwrite").put(photo);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function deletePhoto(id) {
  return new Promise((resolve,reject) => {
    const request = databaseTransaction("readwrite").delete(Number(id));
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/* ==========================================
   INITIAL SAMPLE PHOTOS
========================================== */

async function initializePhotos() {
  const existing = await getAllPhotos();

  if (existing.length === 0) {
    for (const item of samplePhotos) {
      await addPhoto({
        title:item[0],
        category:item[1],
        image:item[2],
        collection:item[3],
        favorite:false,
        published:true,
        createdAt:Date.now()
      });
    }
  }
}

/* ==========================================
   IMAGE HELPERS
========================================== */

function imageURL(photo,width=900) {
  if (photo.blob) return URL.createObjectURL(photo.blob);

  return `https://images.unsplash.com/${photo.image}?auto=format&fit=crop&w=${width}&q=85`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g,char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[char]);
}

function getPhotoImage(photo) {
  return new Promise((resolve,reject) => {
    const image = new Image();

    if (!photo.blob) image.crossOrigin = "anonymous";

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This image could not be loaded for editing."));

    image.src = photo.blob
      ? URL.createObjectURL(photo.blob)
      : imageURL(photo,1800);
  });
}

/* ==========================================
   NOTIFICATIONS
========================================== */

let toastTimer;

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  },2500);
}

/* ==========================================
   LOAD DATA
========================================== */

async function refreshData() {
  photos = await getAllPhotos();
  renderPublicGallery();
  renderManagement();
  renderDashboard();
}

/* ==========================================
   VIEW NAVIGATION
========================================== */

function showView(view) {
  activeView = view;

  document.querySelectorAll(".view").forEach(section => {
    section.classList.toggle("active",section.id === `${view}View`);
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active",button.dataset.view === view);
  });

  window.scrollTo({top:0,behavior:"smooth"});

  if (view === "dashboard") renderDashboard();
}

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click",() => showView(button.dataset.view));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click",() => showView(button.dataset.go));
});

/* ==========================================
   PUBLIC GALLERY
========================================== */

function renderPublicGallery() {
  const search = $("publicSearch")?.value.toLowerCase().trim() || "";

  const filtered = photos.filter(photo => {
    const categoryMatch = publicCategory === "all" || photo.category === publicCategory;

    const searchMatch =
      photo.title.toLowerCase().includes(search) ||
      photo.category.toLowerCase().includes(search) ||
      (photo.collection || "").toLowerCase().includes(search);

    return photo.published && categoryMatch && searchMatch;
  });

  if ($("photoCount")) {
    $("photoCount").textContent = `${filtered.length} PHOTOGRAPHS`;
  }

  const grid = $("publicGrid");
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">No photographs found.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(photo => `
    <article class="gallery-item" data-public-id="${photo.id}">
      <img src="${imageURL(photo)}" alt="${escapeHTML(photo.title)}" loading="lazy">
      <div class="item-overlay">
        <h3>${escapeHTML(photo.title)}</h3>
        <span>${escapeHTML(photo.category.toUpperCase())}</span>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-public-id]").forEach(item => {
    item.addEventListener("click",() => {
      const index = filtered.findIndex(photo => photo.id === Number(item.dataset.publicId));
      openLightbox(filtered,index);
    });
  });
}

$("publicSearch")?.addEventListener("input",renderPublicGallery);

$("publicFilters")?.addEventListener("click",event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  publicCategory = button.dataset.category;
  $("publicFilters").querySelector(".active")?.classList.remove("active");
  button.classList.add("active");

  renderPublicGallery();
});

/* ==========================================
   IMAGE UPLOAD
========================================== */

$("imageUpload")?.addEventListener("change",async event => {
  const files = Array.from(event.target.files);
  if (!files.length) return;

  const allowed = ["image/jpeg","image/png","image/webp","image/gif"];
  const valid = files.filter(file => allowed.includes(file.type));

  if (!valid.length) {
    showToast("Please select valid image files.");
    event.target.value = "";
    return;
  }

  if ($("uploadStatus")) $("uploadStatus").textContent = "Uploading photographs...";

  try {
    let uploaded = 0;

    for (const file of valid) {
      if (file.size > 15 * 1024 * 1024) {
        showToast(`${file.name} exceeds 15 MB.`);
        continue;
      }

      const title = file.name
        .replace(/\.[^/.]+$/,"")
        .replace(/[-_]/g," ");

      await addPhoto({
        title:title.slice(0,60),
        category:"nature",
        collection:"My Uploads",
        blob:file,
        favorite:false,
        published:true,
        createdAt:Date.now()
      });

      uploaded++;
    }

    await refreshData();

    if ($("uploadStatus")) {
      $("uploadStatus").textContent = "Your photographs are stored in this browser.";
    }

    showToast(`${uploaded} photograph(s) uploaded successfully.`);
  } catch(error) {
    console.error(error);
    showToast("Upload failed. Check browser storage.");
  }

  event.target.value = "";
});

/* ==========================================
   MANAGEMENT FILTERS
========================================== */

document.querySelector(".manage-filters")?.addEventListener("click",event => {
  const button = event.target.closest("[data-manage-filter]");
  if (!button) return;

  manageFilter = button.dataset.manageFilter;

  document.querySelector(".manage-filters .active")?.classList.remove("active");
  button.classList.add("active");

  renderManagement();
});

$("manageSearch")?.addEventListener("input",renderManagement);

/* ==========================================
   MANAGEMENT GRID
========================================== */

function renderManagement() {
  if (!$("manageGrid") || !$("manageSearch")) return;

  const search = $("manageSearch").value.toLowerCase().trim();

  const filtered = photos.filter(photo => {
    const matchesSearch =
      photo.title.toLowerCase().includes(search) ||
      photo.category.toLowerCase().includes(search) ||
      (photo.collection || "").toLowerCase().includes(search);

    let matchesFilter = true;

    if (manageFilter === "published") matchesFilter = photo.published;
    if (manageFilter === "draft") matchesFilter = !photo.published;
    if (manageFilter === "favorites") matchesFilter = photo.favorite;

    return matchesSearch && matchesFilter;
  });

  $("manageCount").textContent = `${filtered.length} photographs`;

  const grid = $("manageGrid");

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-manage">
        <h3>No photographs found</h3>
        <p>Upload images or change your filters.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(photo => `
    <article class="manage-card">
      <img src="${imageURL(photo)}" alt="${escapeHTML(photo.title)}" loading="lazy">
      <div class="manage-card-body">
        <div class="manage-card-top">
          <h3>${escapeHTML(photo.title)}</h3>
          <span class="status">${photo.published ? "PUBLISHED" : "DRAFT"}</span>
        </div>
        <p class="meta">
          ${escapeHTML(photo.category.toUpperCase())}
          · ${escapeHTML(photo.collection || "Unsorted")}
        </p>
        <div class="card-actions">
          <button class="action-btn" data-action="edit" data-id="${photo.id}">Edit</button>
          <button class="action-btn ${photo.favorite ? "favorite" : ""}" data-action="favorite" data-id="${photo.id}">
            ${photo.favorite ? "♥ Saved" : "♡ Favorite"}
          </button>
          <button class="action-btn" data-action="publish" data-id="${photo.id}">
            ${photo.published ? "Unpublish" : "Publish"}
          </button>
          <button class="action-btn" data-action="download" data-id="${photo.id}">↓ Download</button>
          <button class="action-btn" data-action="edit-photo" data-id="${photo.id}">✦ Edit Photo</button>
          <button class="action-btn danger" data-action="delete" data-id="${photo.id}">Delete</button>
        </div>
      </div>
    </article>
  `).join("");
}

/* ==========================================
   MANAGEMENT ACTIONS
========================================== */

$("manageGrid")?.addEventListener("click",async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const photo = photos.find(item => item.id === id);
  if (!photo) return;

  const action = button.dataset.action;

  if (action === "edit") openEditModal(photo);
  if (action === "edit-photo") openPhotoEditor(photo);

  if (action === "favorite") {
    photo.favorite = !photo.favorite;
    await updatePhoto(photo);
    await refreshData();
    showToast(photo.favorite ? "Added to favorites." : "Removed from favorites.");
  }

  if (action === "publish") {
    photo.published = !photo.published;
    await updatePhoto(photo);
    await refreshData();
    showToast(photo.published ? "Photograph published." : "Photograph unpublished.");
  }

  if (action === "delete") {
    if (!confirm(`Delete "${photo.title}" permanently?`)) return;
    await deletePhoto(id);
    await refreshData();
    showToast("Photograph deleted.");
  }

  if (action === "download") downloadPhoto(photo);
});

/* ==========================================
   EDIT DETAILS MODAL
========================================== */

function openEditModal(photo) {
  $("editId").value = photo.id;
  $("editTitle").value = photo.title;
  $("editCategory").value = photo.category;
  $("editCollection").value = photo.collection || "";
  $("editPublished").checked = photo.published;
  $("editModal").classList.add("active");
}

function closeEditModal() {
  $("editModal")?.classList.remove("active");
}

$("cancelEdit")?.addEventListener("click",closeEditModal);

$("editModal")?.addEventListener("click",event => {
  if (event.target === $("editModal")) closeEditModal();
});

$("editForm")?.addEventListener("submit",async event => {
  event.preventDefault();

  const id = Number($("editId").value);
  const photo = photos.find(item => item.id === id);
  if (!photo) return;

  photo.title = $("editTitle").value.trim();
  photo.category = $("editCategory").value;
  photo.collection = $("editCollection").value.trim() || "Unsorted";
  photo.published = $("editPublished").checked;

  await updatePhoto(photo);
  closeEditModal();
  await refreshData();

  showToast("Photograph updated successfully.");
});

/* ==========================================
   DOWNLOAD
========================================== */

async function downloadPhoto(photo) {
  try {
    let url;

    if (photo.blob) {
      url = URL.createObjectURL(photo.blob);
    } else {
      const response = await fetch(imageURL(photo,1400));
      if (!response.ok) throw new Error("Download failed");
      url = URL.createObjectURL(await response.blob());
    }

    const link = document.createElement("a");
    link.href = url;
    link.download = `${photo.title.replace(/[^a-z0-9]/gi,"-")}.jpg`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url),2000);
  } catch(error) {
    console.error(error);
    showToast("Download unavailable for this image.");
  }
}

/* ==========================================
   LIGHTBOX
========================================== */

function openLightbox(list,index) {
  lightboxPhotos = list;
  lightboxIndex = index;
  updateLightbox();

  $("lightbox").classList.add("active");
  document.body.style.overflow = "hidden";
}

function updateLightbox() {
  const photo = lightboxPhotos[lightboxIndex];
  if (!photo) return;

  $("lightboxImage").src = imageURL(photo,1400);
  $("lightboxImage").alt = photo.title;
  $("lightboxTitle").textContent = photo.title;
  $("lightboxCategory").textContent = photo.category.toUpperCase();
}

function closeLightbox() {
  $("lightbox")?.classList.remove("active");
  document.body.style.overflow = "";
}

function nextImage() {
  if (!lightboxPhotos.length) return;
  lightboxIndex = (lightboxIndex + 1) % lightboxPhotos.length;
  updateLightbox();
}

function previousImage() {
  if (!lightboxPhotos.length) return;

  lightboxIndex = (lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length;
  updateLightbox();
}

$("closeLightbox")?.addEventListener("click",closeLightbox);
$("nextImage")?.addEventListener("click",nextImage);
$("prevImage")?.addEventListener("click",previousImage);

$("lightboxDownload")?.addEventListener("click",() => {
  const photo = lightboxPhotos[lightboxIndex];
  if (photo) downloadPhoto(photo);
});

$("lightbox")?.addEventListener("click",event => {
  if (event.target === $("lightbox")) closeLightbox();
});

/* ==========================================
   FRAME 3.2 — PHOTO EDITOR
========================================== */

let editorPhoto = null;
let editorImage = null;
let editorImageURL = null;
let editorRotation = 0;
let editorSettings = {};
let editorComparing = false;
let editorLoading = false;

/* MANUAL CROP STATE */

let manualCropApplied = null;
let manualCropActive = false;
let manualCropBeforeSession = null;
let cropOverlay = null;
let cropBox = null;
let cropDrag = null;
let cropSelection = null;

const editorDefaults = {
  brightness:100,
  contrast:100,
  saturation:100,
  temperature:0,
  zoom:1,
  ratio:"original"
};

const editorPresets = {
  original:{brightness:100,contrast:100,saturation:100,temperature:0},
  cinematic:{brightness:92,contrast:125,saturation:82,temperature:-8},
  vintage:{brightness:105,contrast:90,saturation:75,temperature:24},
  mono:{brightness:100,contrast:120,saturation:0,temperature:0},
  warm:{brightness:105,contrast:105,saturation:112,temperature:35},
  cool:{brightness:100,contrast:108,saturation:95,temperature:-35}
};

function editorElement(...ids) {
  for (const id of ids) {
    const element = $(id);
    if (element) return element;
  }
  return null;
}

/* ==========================================
   EDITOR CONTROL VALUES
========================================== */

function setEditorControl(name,value) {
  const map = {
    brightness:["editorBrightness","brightness"],
    contrast:["editorContrast","contrast"],
    saturation:["editorSaturation","saturation"],
    temperature:["editorTemperature","temperature"],
    zoom:["editorZoom","zoom"]
  };

  const element = editorElement(...(map[name] || []));

  if (element) {
    element.value = name === "zoom"
      ? Math.round(Number(value) * 100)
      : value;
  }

  const outputMap = {
    brightness:["brightnessValue","editorBrightnessValue"],
    contrast:["contrastValue","editorContrastValue"],
    saturation:["saturationValue","editorSaturationValue"],
    temperature:["temperatureValue","editorTemperatureValue"],
    zoom:["zoomValue","editorZoomValue"]
  };

  const output = editorElement(...(outputMap[name] || []));

  if (output) {
    output.textContent = name === "zoom"
      ? `${Math.round(Number(value) * 100)}%`
      : name === "temperature"
        ? `${value > 0 ? "+" : ""}${value}`
        : `${value}`;
  }
}

function syncEditorControls() {
  Object.entries(editorSettings).forEach(([name,value]) => {
    if (name !== "ratio") setEditorControl(name,value);
  });

  const ratio = editorElement("cropRatio");
  if (ratio) ratio.value = editorSettings.ratio;
}

/* ==========================================
   RESET EDITOR
========================================== */

function resetEditorSettings() {
  cancelManualCrop(true);

  editorSettings = {...editorDefaults};
  editorRotation = 0;
  editorComparing = false;
  manualCropApplied = null;

  syncEditorControls();

  $("compareBtn")?.classList.remove("active");

  if ($("compareBtn")) $("compareBtn").textContent = "Before / After";

  document.querySelectorAll("[data-preset]").forEach(button => {
    button.classList.toggle("active",button.dataset.preset === "original");
  });

  if ($("cropStatus")) $("cropStatus").textContent = "OFF";
  if ($("cropDimensions")) $("cropDimensions").textContent = "No crop selected.";

  renderEditorCanvas();
}

/* ==========================================
   OPEN PHOTO EDITOR
========================================== */

async function openPhotoEditor(photo) {
  if (!photo) return;

  if (!$("photoEditor") || !$("editorCanvas")) {
    showToast("Editor layout is missing. Check your index.html.");
    return;
  }

  editorPhoto = photo;
  editorLoading = true;
  manualCropApplied = null;
  manualCropActive = false;

  removeCropOverlay();

  $("photoEditor").classList.add("active");
  document.body.style.overflow = "hidden";
  $("editorImageName").textContent = photo.title;

  const canvas = $("editorCanvas");
  canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height);

  try {
    if (editorImageURL) {
      URL.revokeObjectURL(editorImageURL);
      editorImageURL = null;
    }

    editorImage = await getPhotoImage(photo);

    if (photo.blob) editorImageURL = editorImage.src;

    editorSettings = {...editorDefaults};
    editorRotation = 0;
    editorComparing = false;

    syncEditorControls();

    $("compareBtn")?.classList.remove("active");
    if ($("compareBtn")) $("compareBtn").textContent = "Before / After";

    document.querySelectorAll("[data-preset]").forEach(button => {
      button.classList.toggle("active",button.dataset.preset === "original");
    });

    editorLoading = false;
    renderEditorCanvas();

  } catch(error) {
    console.error("Editor loading error:",error);
    showToast("Could not load this image. Try uploading a local photo.");
    closePhotoEditor();
  } finally {
    editorLoading = false;
  }
}

/* ==========================================
   CLOSE PHOTO EDITOR
========================================== */

function closePhotoEditor() {
  removeCropOverlay();

  $("photoEditor")?.classList.remove("active");

  if (!$("lightbox")?.classList.contains("active")) {
    document.body.style.overflow = "";
  }

  editorPhoto = null;
  editorImage = null;
  editorLoading = false;
  manualCropActive = false;
  manualCropApplied = null;
  manualCropBeforeSession = null;

  if (editorImageURL) {
    URL.revokeObjectURL(editorImageURL);
    editorImageURL = null;
  }

  editorComparing = false;
}

/* ==========================================
   EDITOR FILTER
========================================== */

function getEditorFilter(settings) {
  return `
    brightness(${settings.brightness}%)
    contrast(${settings.contrast}%)
    saturate(${settings.saturation}%)
  `;
}

/* ==========================================
   CROP DIMENSIONS
========================================== */

function getCropDimensions(width,height,ratioValue,zoom) {
  let ratio;

  if (ratioValue === "original" || ratioValue === "free") {
    ratio = width / height;
  } else {
    const parts = ratioValue.split(":").map(Number);

    if (
      parts.length !== 2 ||
      !Number.isFinite(parts[0]) ||
      !Number.isFinite(parts[1]) ||
      parts[0] <= 0 ||
      parts[1] <= 0
    ) {
      ratio = width / height;
    } else {
      ratio = parts[0] / parts[1];
    }
  }

  let cropWidth = width;
  let cropHeight = height;

  if (width / height > ratio) {
    cropWidth = height * ratio;
  } else {
    cropHeight = width / ratio;
  }

  const safeZoom = Math.max(1,Math.min(2,Number(zoom) || 1));

  cropWidth /= safeZoom;
  cropHeight /= safeZoom;

  return {
    x:(width - cropWidth) / 2,
    y:(height - cropHeight) / 2,
    width:cropWidth,
    height:cropHeight
  };
}

/* ==========================================
   ROTATED IMAGE DIMENSIONS
========================================== */

function getRotatedDimensions() {
  const width = editorImage.naturalWidth;
  const height = editorImage.naturalHeight;
  const radians = editorRotation * Math.PI / 180;

  return {
    width:Math.ceil(
      Math.abs(width * Math.cos(radians)) +
      Math.abs(height * Math.sin(radians))
    ),
    height:Math.ceil(
      Math.abs(width * Math.sin(radians)) +
      Math.abs(height * Math.cos(radians))
    )
  };
}

/* ==========================================
   RENDER EDITOR CANVAS
========================================== */

function renderEditorCanvas() {
  if (!editorImage || editorLoading) return;

  const canvas = $("editorCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const settings = editorComparing
    ? {...editorDefaults}
    : {...editorSettings};

  const sourceWidth = editorImage.naturalWidth;
  const sourceHeight = editorImage.naturalHeight;

  if (!sourceWidth || !sourceHeight) return;

  const radians = editorRotation * Math.PI / 180;
  const dimensions = getRotatedDimensions();

  const rotatedCanvas = document.createElement("canvas");

  rotatedCanvas.width = dimensions.width;
  rotatedCanvas.height = dimensions.height;

  const rotatedContext = rotatedCanvas.getContext("2d");

  rotatedContext.translate(rotatedCanvas.width / 2,rotatedCanvas.height / 2);
  rotatedContext.rotate(radians);

  rotatedContext.drawImage(
    editorImage,
    -sourceWidth / 2,
    -sourceHeight / 2,
    sourceWidth,
    sourceHeight
  );

  const defaultCrop = getCropDimensions(
    rotatedCanvas.width,
    rotatedCanvas.height,
    settings.ratio,
    settings.zoom
  );

  const crop = !editorComparing && manualCropApplied
    ? {...manualCropApplied}
    : defaultCrop;

  const maxDimension = 2400;

  const scale = Math.min(
    1,
    maxDimension / Math.max(crop.width,crop.height)
  );

  const outputWidth = Math.max(1,Math.round(crop.width * scale));
  const outputHeight = Math.max(1,Math.round(crop.height * scale));

  canvas.width = outputWidth;
  canvas.height = outputHeight;

  ctx.clearRect(0,0,outputWidth,outputHeight);
  ctx.filter = getEditorFilter(settings);

  ctx.drawImage(
    rotatedCanvas,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    outputWidth,
    outputHeight
  );

  ctx.filter = "none";

  if (settings.temperature > 0) {
    ctx.fillStyle = `rgba(255,145,55,${settings.temperature / 250})`;
    ctx.fillRect(0,0,outputWidth,outputHeight);
  } else if (settings.temperature < 0) {
    ctx.fillStyle = `rgba(75,155,255,${Math.abs(settings.temperature) / 250})`;
    ctx.fillRect(0,0,outputWidth,outputHeight);
  }

  if (manualCropActive) {
    positionCropOverlay();
  }
}

/* ==========================================
   MANUAL CROP — OVERLAY
========================================== */

function createCropOverlay() {
  const canvas = $("editorCanvas");
  const wrapper = $("editorCanvasWrap") || canvas?.parentElement;

  if (!canvas || !wrapper) {
    showToast("Crop preview area not found.");
    return;
  }

  removeCropOverlay();

  wrapper.style.position = "relative";

  cropOverlay = document.createElement("div");
  cropOverlay.id = "frameCropOverlay";

  Object.assign(cropOverlay.style,{
    position:"absolute",
    zIndex:"30",
    cursor:"crosshair",
    touchAction:"none",
    userSelect:"none"
  });

  cropBox = document.createElement("div");
  cropBox.id = "frameCropBox";

  Object.assign(cropBox.style,{
    position:"absolute",
    display:"none",
    border:"2px solid #c9f45b",
    boxShadow:"0 0 0 9999px rgba(0,0,0,.58)",
    cursor:"move",
    boxSizing:"border-box"
  });

  ["nw","ne","sw","se"].forEach(position => {
    const handle = document.createElement("div");
    handle.dataset.handle = position;

    Object.assign(handle.style,{
      position:"absolute",
      width:"13px",
      height:"13px",
      background:"#ff75ac",
      border:"2px solid #fff",
      borderRadius:"50%",
      zIndex:"2"
    });

    if (position.includes("n")) handle.style.top = "-7px";
    if (position.includes("s")) handle.style.bottom = "-7px";
    if (position.includes("w")) handle.style.left = "-7px";
    if (position.includes("e")) handle.style.right = "-7px";

    cropBox.appendChild(handle);
  });

  cropOverlay.appendChild(cropBox);
  wrapper.appendChild(cropOverlay);

  positionCropOverlay();

  cropOverlay.addEventListener("pointerdown",cropPointerDown);
  cropOverlay.addEventListener("pointermove",cropPointerMove);
  cropOverlay.addEventListener("pointerup",cropPointerUp);
  cropOverlay.addEventListener("pointercancel",cropPointerUp);
}

/* ==========================================
   FIXED OVERLAY POSITION
========================================== */

function positionCropOverlay() {
  const canvas = $("editorCanvas");

  if (!cropOverlay || !canvas) return;

  const wrapper = $("editorCanvasWrap") || canvas.parentElement;

  if (!wrapper) return;

  const canvasRect = canvas.getBoundingClientRect();
  const wrapperRect = wrapper.getBoundingClientRect();

  Object.assign(cropOverlay.style,{
    left:`${canvasRect.left - wrapperRect.left}px`,
    top:`${canvasRect.top - wrapperRect.top}px`,
    width:`${canvasRect.width}px`,
    height:`${canvasRect.height}px`
  });

  if (cropSelection) {
    renderCropSelection();
  }
}

function removeCropOverlay() {
  cropOverlay?.remove();
  cropOverlay = null;
  cropBox = null;
  cropSelection = null;
  cropDrag = null;
}

/* ==========================================
   MANUAL CROP — DRAWING AND RESIZING
========================================== */

function cropPoint(event) {
  const rect = cropOverlay.getBoundingClientRect();

  return {
    x:Math.max(0,Math.min(rect.width,event.clientX - rect.left)),
    y:Math.max(0,Math.min(rect.height,event.clientY - rect.top))
  };
}

function renderCropSelection() {
  if (!cropBox || !cropSelection) return;

  const {x,y,width,height} = cropSelection;

  Object.assign(cropBox.style,{
    display:"block",
    left:`${x}px`,
    top:`${y}px`,
    width:`${width}px`,
    height:`${height}px`
  });

  const status = $("cropStatus");
  const dimensions = $("cropDimensions");

  if (status) status.textContent = "SELECTING";

  if (dimensions) {
    dimensions.textContent = `${Math.round(width)} × ${Math.round(height)} preview pixels`;
  }
}

function cropPointerDown(event) {
  if (!manualCropActive || !cropOverlay) return;

  event.preventDefault();

  const point = cropPoint(event);
  const handle = event.target.dataset.handle;
  const onBox = event.target === cropBox || Boolean(handle);

  if (handle && cropSelection) {
    cropDrag = {
      type:"resize",
      handle,
      start:point,
      original:{...cropSelection}
    };
  } else if (onBox && cropSelection) {
    cropDrag = {
      type:"move",
      start:point,
      original:{...cropSelection}
    };
  } else {
    cropSelection = {
      x:point.x,
      y:point.y,
      width:0,
      height:0
    };

    cropDrag = {
      type:"draw",
      start:point
    };

    renderCropSelection();
  }

  cropOverlay.setPointerCapture(event.pointerId);
}

function cropPointerMove(event) {
  if (!cropDrag || !cropOverlay) return;

  event.preventDefault();

  const point = cropPoint(event);
  const bounds = cropOverlay.getBoundingClientRect();

  if (cropDrag.type === "draw") {
    const x = Math.min(cropDrag.start.x,point.x);
    const y = Math.min(cropDrag.start.y,point.y);

    cropSelection = {
      x,
      y,
      width:Math.abs(point.x - cropDrag.start.x),
      height:Math.abs(point.y - cropDrag.start.y)
    };
  }

  if (cropDrag.type === "move") {
    const original = cropDrag.original;

    const x = original.x + point.x - cropDrag.start.x;
    const y = original.y + point.y - cropDrag.start.y;

    cropSelection = {
      ...original,
      x:Math.max(0,Math.min(bounds.width - original.width,x)),
      y:Math.max(0,Math.min(bounds.height - original.height,y))
    };
  }

  if (cropDrag.type === "resize") {
    const original = cropDrag.original;
    const handle = cropDrag.handle;

    let left = original.x;
    let top = original.y;
    let right = original.x + original.width;
    let bottom = original.y + original.height;

    if (handle.includes("w")) left = Math.min(right - 20,Math.max(0,point.x));
    if (handle.includes("e")) right = Math.max(left + 20,Math.min(bounds.width,point.x));
    if (handle.includes("n")) top = Math.min(bottom - 20,Math.max(0,point.y));
    if (handle.includes("s")) bottom = Math.max(top + 20,Math.min(bounds.height,point.y));

    cropSelection = {
      x:left,
      y:top,
      width:right - left,
      height:bottom - top
    };
  }

  renderCropSelection();
}

function cropPointerUp() {
  cropDrag = null;
}

/* ==========================================
   START MANUAL CROP
========================================== */

function startManualCrop() {
  if (!editorImage) {
    showToast("Open a photograph first.");
    return;
  }

  if (manualCropActive) return;

  manualCropBeforeSession = manualCropApplied
    ? {...manualCropApplied}
    : null;

  manualCropActive = true;
  cropSelection = null;

  createCropOverlay();

  if (!cropOverlay) {
    manualCropActive = false;
    return;
  }

  if ($("cropStatus")) $("cropStatus").textContent = "DRAW AREA";
  if ($("cropDimensions")) $("cropDimensions").textContent = "Drag on the image to select an area.";

  showToast("Drag on the image to select your crop.");
}

/* ==========================================
   APPLY MANUAL CROP
========================================== */

function applyManualCrop() {
  if (!manualCropActive || !cropSelection || !cropOverlay) {
    showToast("Select an area before applying the crop.");
    return;
  }

  const canvas = $("editorCanvas");
  const rect = cropOverlay.getBoundingClientRect();
  const selected = cropSelection;

  if (selected.width < 20 || selected.height < 20) {
    showToast("Select a larger crop area.");
    return;
  }

  const dimensions = getRotatedDimensions();

  const baseCrop = manualCropApplied
    ? {...manualCropApplied}
    : getCropDimensions(
        dimensions.width,
        dimensions.height,
        editorSettings.ratio,
        editorSettings.zoom
      );

  const sourceX = selected.x / rect.width * baseCrop.width;
  const sourceY = selected.y / rect.height * baseCrop.height;
  const sourceWidth = selected.width / rect.width * baseCrop.width;
  const sourceHeight = selected.height / rect.height * baseCrop.height;

  manualCropApplied = {
    x:baseCrop.x + sourceX,
    y:baseCrop.y + sourceY,
    width:sourceWidth,
    height:sourceHeight
  };

  manualCropActive = false;
  manualCropBeforeSession = null;

  removeCropOverlay();
  renderEditorCanvas();

  if ($("cropStatus")) $("cropStatus").textContent = "APPLIED";
  if ($("cropDimensions")) {
    $("cropDimensions").textContent =
      `${Math.round(manualCropApplied.width)} × ${Math.round(manualCropApplied.height)} source pixels`;
  }

  showToast("Manual crop applied!");
}

/* ==========================================
   CANCEL MANUAL CROP
========================================== */

function cancelManualCrop(silent=false) {
  if (!manualCropActive && !cropOverlay) return;

  manualCropApplied = manualCropBeforeSession
    ? {...manualCropBeforeSession}
    : null;

  manualCropActive = false;
  manualCropBeforeSession = null;

  removeCropOverlay();

  if ($("cropStatus")) {
    $("cropStatus").textContent = manualCropApplied ? "APPLIED" : "OFF";
  }

  if ($("cropDimensions")) {
    $("cropDimensions").textContent = manualCropApplied
      ? "Previous crop restored."
      : "No crop selected.";
  }

  renderEditorCanvas();

  if (!silent) showToast("Manual crop cancelled.");
}

/* ==========================================
   MANUAL CROP BUTTONS
========================================== */

$("startManualCrop")?.addEventListener("click",startManualCrop);
$("applyManualCrop")?.addEventListener("click",applyManualCrop);
$("cancelManualCrop")?.addEventListener("click",() => cancelManualCrop());

/* ==========================================
   PRESETS
========================================== */

function applyEditorPreset(preset) {
  if (!editorPresets[preset]) return;

  editorSettings = {
    ...editorSettings,
    ...editorPresets[preset]
  };

  syncEditorControls();

  document.querySelectorAll("[data-preset]").forEach(button => {
    button.classList.toggle("active",button.dataset.preset === preset);
  });

  renderEditorCanvas();
}

/* ==========================================
   ROTATION
========================================== */

function rotateEditor(direction) {
  cancelManualCrop(true);
  manualCropApplied = null;

  editorRotation = (editorRotation + direction + 360) % 360;

  if ($("cropStatus")) $("cropStatus").textContent = "OFF";
  if ($("cropDimensions")) $("cropDimensions").textContent = "No crop selected.";

  renderEditorCanvas();
}

/* ==========================================
   UPDATE EDITOR VALUES
========================================== */

function updateEditorValue(name,value) {
  if (name === "ratio") {
    editorSettings.ratio = value;
    manualCropApplied = null;
  } else if (name === "zoom") {
    editorSettings.zoom = Number(value) / 100;
    manualCropApplied = null;
  } else {
    editorSettings[name] = Number(value);
  }

  setEditorControl(name,editorSettings[name]);

  document.querySelectorAll("[data-preset]").forEach(button => {
    button.classList.remove("active");
  });

  if (name === "ratio" || name === "zoom") {
    if ($("cropStatus")) $("cropStatus").textContent = "OFF";
    if ($("cropDimensions")) $("cropDimensions").textContent = "No crop selected.";
  }

  renderEditorCanvas();
}

/* ==========================================
   EDITOR OPEN BUTTONS
========================================== */

$("lightboxEdit")?.addEventListener("click",() => {
  const photo = lightboxPhotos[lightboxIndex];
  if (!photo) return;

  closeLightbox();
  openPhotoEditor(photo);
});

/* ==========================================
   EDITOR CONTROLS
========================================== */

const editorControlBindings = [
  ["editorBrightness","brightness"],
  ["brightness","brightness"],
  ["editorContrast","contrast"],
  ["contrast","contrast"],
  ["editorSaturation","saturation"],
  ["saturation","saturation"],
  ["editorTemperature","temperature"],
  ["temperature","temperature"],
  ["editorZoom","zoom"],
  ["zoom","zoom"]
];

editorControlBindings.forEach(([id,name]) => {
  const element = $(id);
  if (!element) return;

  element.addEventListener("input",() => {
    updateEditorValue(name,element.value);
  });
});

$("cropRatio")?.addEventListener("change",event => {
  updateEditorValue("ratio",event.target.value);
});

$("rotateLeft")?.addEventListener("click",() => rotateEditor(-90));
$("rotateRight")?.addEventListener("click",() => rotateEditor(90));

document.querySelectorAll("[data-preset]").forEach(button => {
  button.addEventListener("click",() => applyEditorPreset(button.dataset.preset));
});

/* ==========================================
   BEFORE / AFTER
========================================== */

$("compareBtn")?.addEventListener("click",() => {
  if (!editorImage) return;

  editorComparing = !editorComparing;

  $("compareBtn").classList.toggle("active",editorComparing);
  $("compareBtn").textContent = editorComparing ? "Show Edited" : "Before / After";

  renderEditorCanvas();
});

/* ==========================================
   RESET AND CLOSE
========================================== */

$("resetEditor")?.addEventListener("click",resetEditorSettings);
$("cancelEditor")?.addEventListener("click",closePhotoEditor);
$("closeEditor")?.addEventListener("click",closePhotoEditor);

$("photoEditor")?.addEventListener("click",event => {
  if (event.target === $("photoEditor")) closePhotoEditor();
});

/* ==========================================
   SAVE EDITED COPY
========================================== */

$("saveEditedPhoto")?.addEventListener("click",async () => {
  if (!editorPhoto || !editorImage) {
    showToast("Open a photograph first.");
    return;
  }

  if (manualCropActive) {
    showToast("Apply or cancel your manual crop first.");
    return;
  }

  const button = $("saveEditedPhoto");
  button.disabled = true;
  button.textContent = "SAVING...";

  const previousCompareState = editorComparing;

  try {
    editorComparing = false;
    renderEditorCanvas();

    const canvas = $("editorCanvas");

    const blob = await new Promise((resolve,reject) => {
      canvas.toBlob(result => {
        if (result) resolve(result);
        else reject(new Error("Could not export the edited image."));
      },"image/jpeg",0.94);
    });

    await addPhoto({
      title:`${editorPhoto.title} (Edited)`.slice(0,60),
      category:editorPhoto.category,
      collection:"Edited",
      blob,
      favorite:false,
      published:false,
      createdAt:Date.now(),
      editedFrom:editorPhoto.id
    });

    await refreshData();
    closePhotoEditor();

    showToast("Edited copy saved! Original preserved.");

  } catch(error) {
    console.error("Editor save error:",error);

    editorComparing = previousCompareState;
    renderEditorCanvas();

    showToast(error.name === "SecurityError"
      ? "This image cannot be exported because of its source permissions."
      : "Could not save the edited photo.");
  } finally {
    button.disabled = false;
    button.textContent = "Save edited copy ↗";
  }
});

/* ==========================================
   KEYBOARD SHORTCUTS
========================================== */

document.addEventListener("keydown",event => {
  if ($("photoEditor")?.classList.contains("active")) {
    if (event.key === "Escape") {
      if (manualCropActive) cancelManualCrop();
      else closePhotoEditor();
    }
    return;
  }

  if ($("lightbox")?.classList.contains("active")) {
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowRight") nextImage();
    if (event.key === "ArrowLeft") previousImage();
  }

  if (event.key === "Escape") closeEditModal();
});

/* ==========================================
   DASHBOARD
========================================== */

function renderDashboard() {
  if (!$("categoryChart")) return;

  const published = photos.filter(photo => photo.published).length;
  const favorites = photos.filter(photo => photo.favorite).length;

  const collections = new Set(
    photos.map(photo => photo.collection || "Unsorted")
  );

  $("totalStat").textContent = photos.length;
  $("publishedStat").textContent = published;
  $("favoriteStat").textContent = favorites;
  $("collectionStat").textContent = collections.size;

  const categories = ["nature","architecture","travel","urban"];

  const counts = categories.map(category =>
    photos.filter(photo => photo.category === category).length
  );

  const canvas = $("categoryChart");

  if (chart) chart.destroy();

  if (typeof Chart !== "undefined") {
    chart = new Chart(canvas,{
      type:"doughnut",
      data:{
        labels:categories.map(category =>
          category.charAt(0).toUpperCase() + category.slice(1)
        ),
        datasets:[{
          data:counts,
          backgroundColor:["#c9f45b","#8850c7","#ff75ac","#51435f"],
          borderColor:"#19191f",
          borderWidth:4,
          hoverOffset:8
        }]
      },
      options:{
        responsive:true,
        maintainAspectRatio:false,
        plugins:{
          legend:{
            position:"bottom",
            labels:{
              color:"#aaa4b3",
              padding:20,
              usePointStyle:true,
              font:{size:11}
            }
          }
        }
      }
    });
  }

  const recent = [...photos]
    .sort((a,b) => b.createdAt - a.createdAt)
    .slice(0,4);

  if ($("recentPhotos")) {
    $("recentPhotos").innerHTML = recent.length
      ? recent.map(photo => `
        <div class="recent-item">
          <img src="${imageURL(photo,150)}" alt="">
          <div>
            <strong>${escapeHTML(photo.title)}</strong>
            <span>${escapeHTML(photo.category)} · ${photo.published ? "Published" : "Draft"}</span>
          </div>
        </div>
      `).join("")
      : "<p class='muted'>No photographs yet.</p>";
  }
}

/* ==========================================
   CSV EXPORT
========================================== */

$("exportBtn")?.addEventListener("click",() => {
  const headers = [
    "ID","Title","Category","Collection","Published","Favorite","Created"
  ];

  const rows = photos.map(photo => [
    photo.id,
    photo.title,
    photo.category,
    photo.collection || "",
    photo.published ? "Yes" : "No",
    photo.favorite ? "Yes" : "No",
    new Date(photo.createdAt).toLocaleDateString()
  ]);

  const csv = [headers,...rows].map(row =>
    row.map(value => `"${String(value).replace(/"/g,'""')}"`).join(",")
  ).join("\n");

  const blob = new Blob(["\uFEFF" + csv],{
    type:"text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "FRAME-photo-collection.csv";
  link.click();

  URL.revokeObjectURL(url);
  showToast("CSV exported successfully.");
});

/* ==========================================
   START APPLICATION
========================================== */

async function startFrame() {
  try {
    if (!("indexedDB" in window)) {
      throw new Error("IndexedDB is not supported.");
    }

    db = await openDatabase();
    await initializePhotos();
    await refreshData();

    showView("gallery");
  } catch(error) {
    console.error("FRAME initialization error:",error);
    showToast("FRAME could not initialize. Check the browser console.");
  }
}

startFrame();
