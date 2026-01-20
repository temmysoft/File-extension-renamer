const { ipcRenderer } = require('electron');
const path = require('path');

// State
let selectedFiles = [];
let currentExtension = '';

// Common extension suggestions
const commonExtensions = [
    'apk', 'xapk', 'zip', 'rar', '7z', 'tar', 'gz',
    'pdf', 'doc', 'docx', 'txt', 'rtf',
    'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp',
    'mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv',
    'mp3', 'wav', 'flac', 'aac', 'ogg',
    'exe', 'msi', 'dmg', 'iso',
    'html', 'css', 'js', 'json', 'xml',
    'csv', 'xlsx', 'xls'
];

// DOM Elements
const uploadSection = document.getElementById('uploadSection');
const filesSection = document.getElementById('filesSection');
const selectFilesBtn = document.getElementById('selectFilesBtn');
const selectFolderBtn = document.getElementById('selectFolderBtn');
const clearBtn = document.getElementById('clearBtn');
const renameBtn = document.getElementById('renameBtn');
const filesContainer = document.getElementById('filesContainer');
const newExtension = document.getElementById('newExtension');
const suggestions = document.getElementById('suggestions');
const fileCount = document.getElementById('fileCount');
const changeCount = document.getElementById('changeCount');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');

// Event Listeners
selectFilesBtn.addEventListener('click', async () => {
    const result = await ipcRenderer.invoke('select-files');
    if (!result.canceled && result.files.length > 0) {
        selectedFiles = result.files;
        showFilesSection();
        updateUI();
    }
});

selectFolderBtn.addEventListener('click', async () => {
    const result = await ipcRenderer.invoke('select-folder');
    if (!result.canceled && result.files.length > 0) {
        selectedFiles = result.files;
        showFilesSection();
        updateUI();
    }
});

clearBtn.addEventListener('click', () => {
    selectedFiles = [];
    currentExtension = '';
    newExtension.value = '';
    showUploadSection();
});

renameBtn.addEventListener('click', async () => {
    await performRename();
});

newExtension.addEventListener('input', (e) => {
    const value = e.target.value.toLowerCase().replace(/^\./, '');
    currentExtension = value;

    if (value.length > 0) {
        const filtered = commonExtensions.filter(ext => ext.includes(value));
        showSuggestions(filtered);
    } else {
        hideSuggestions();
    }

    updateUI();
});

newExtension.addEventListener('blur', () => {
    setTimeout(() => hideSuggestions(), 200);
});

// Functions
function showFilesSection() {
    uploadSection.style.display = 'none';
    filesSection.style.display = 'block';
}

function showUploadSection() {
    uploadSection.style.display = 'flex';
    filesSection.style.display = 'none';
}

function updateUI() {
    // Update file count
    fileCount.textContent = `${selectedFiles.length} file${selectedFiles.length !== 1 ? 's' : ''} selected`;

    // Render files
    renderFiles();

    // Update change count
    const willChange = selectedFiles.filter(f => currentExtension && f.ext !== currentExtension).length;
    changeCount.textContent = `${willChange} file${willChange !== 1 ? 's' : ''} will be renamed`;

    // Enable/disable rename button
    renameBtn.disabled = willChange === 0 || !currentExtension;
}

function renderFiles() {
    filesContainer.innerHTML = '';

    selectedFiles.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';

        const icon = getFileIcon(file.ext);
        const newExt = currentExtension || file.ext;
        const willChange = currentExtension && file.ext !== currentExtension;

        fileItem.innerHTML = `
            <div class="file-icon">${icon}</div>
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-path">${file.dir}</div>
            </div>
            <div class="extension-display">
                <span class="ext-badge ext-old">${file.ext || 'none'}</span>
                ${willChange ? `
                    <span class="ext-arrow">→</span>
                    <span class="ext-badge ext-new">${newExt}</span>
                ` : ''}
            </div>
            <div class="file-actions">
                <button class="action-btn action-delete" data-index="${index}" title="Remove">
                    🗑️
                </button>
            </div>
        `;

        filesContainer.appendChild(fileItem);
    });

    // Add delete listeners
    document.querySelectorAll('.action-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.dataset.index);
            selectedFiles.splice(index, 1);
            if (selectedFiles.length === 0) {
                showUploadSection();
            } else {
                updateUI();
            }
        });
    });
}

function getFileIcon(ext) {
    const iconMap = {
        // Archives
        'zip': '📦', 'rar': '📦', '7z': '📦', 'tar': '📦', 'gz': '📦',
        'apk': '📱', 'xapk': '📱',
        // Documents
        'pdf': '📄', 'doc': '📝', 'docx': '📝', 'txt': '📝', 'rtf': '📝',
        // Images
        'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️', 'bmp': '🖼️', 'svg': '🖼️', 'webp': '🖼️',
        // Videos
        'mp4': '🎬', 'avi': '🎬', 'mkv': '🎬', 'mov': '🎬', 'wmv': '🎬', 'flv': '🎬',
        // Audio
        'mp3': '🎵', 'wav': '🎵', 'flac': '🎵', 'aac': '🎵', 'ogg': '🎵',
        // Executables
        'exe': '⚙️', 'msi': '⚙️', 'dmg': '⚙️', 'iso': '💿',
        // Code
        'html': '🌐', 'css': '🎨', 'js': '⚡', 'json': '📋', 'xml': '📋',
        // Data
        'csv': '📊', 'xlsx': '📊', 'xls': '📊'
    };

    return iconMap[ext.toLowerCase()] || '📄';
}

function showSuggestions(filtered) {
    if (filtered.length === 0) {
        hideSuggestions();
        return;
    }

    suggestions.innerHTML = '';
    filtered.forEach(ext => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.textContent = ext;
        item.addEventListener('click', () => {
            newExtension.value = ext;
            currentExtension = ext;
            hideSuggestions();
            updateUI();
        });
        suggestions.appendChild(item);
    });

    suggestions.classList.add('show');
}

function hideSuggestions() {
    suggestions.classList.remove('show');
}

async function performRename() {
    const operations = selectedFiles
        .filter(f => currentExtension && f.ext !== currentExtension)
        .map(f => {
            const newFileName = `${f.name}.${currentExtension}`;
            const newPath = path.join(f.dir, newFileName);
            return {
                oldPath: f.path,
                newPath: newPath
            };
        });

    if (operations.length === 0) {
        showToast('No files to rename', 'info');
        return;
    }

    // Disable button during operation
    renameBtn.disabled = true;
    renameBtn.innerHTML = '<span class="btn-icon">⏳</span> Renaming...';

    try {
        const results = await ipcRenderer.invoke('rename-files', operations);

        const successCount = results.filter(r => r.success).length;
        const failCount = results.filter(r => !r.success).length;

        if (failCount === 0) {
            showToast(`✅ Successfully renamed ${successCount} file${successCount !== 1 ? 's' : ''}!`, 'success');

            // Update selectedFiles with new paths
            results.forEach((result, index) => {
                if (result.success) {
                    const file = selectedFiles.find(f => f.path === result.oldPath);
                    if (file) {
                        file.path = result.newPath;
                        file.ext = currentExtension;
                        file.fullName = path.basename(result.newPath);
                    }
                }
            });

            // Reset extension input
            currentExtension = '';
            newExtension.value = '';
            updateUI();
        } else {
            showToast(`⚠️ Renamed ${successCount} files, ${failCount} failed`, 'error');

            // Remove failed files from list
            const failedPaths = results.filter(r => !r.success).map(r => r.oldPath);
            selectedFiles = selectedFiles.filter(f => !failedPaths.includes(f.path));

            if (selectedFiles.length === 0) {
                showUploadSection();
            } else {
                updateUI();
            }
        }
    } catch (error) {
        showToast(`❌ Error: ${error.message}`, 'error');
    }

    // Re-enable button
    renameBtn.disabled = false;
    renameBtn.innerHTML = '<span class="btn-icon">✅</span> Rename Files';
}

function showToast(message, type = 'info') {
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Initialize
updateUI();
