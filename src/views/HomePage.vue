<script setup>
import { ref, onMounted, provide, onUnmounted, computed } from "vue";
import { useFileStore } from "@/stores/fileStore";
import { formatDate } from "@/utils/DateUtil";

import GenericModal from "./components/GenericModal.vue";
import LockerDialog from "./components/LockerDialog.vue";

const fileStore = useFileStore();
const show = ref(false);
const isDark = ref(false);
const searchQuery = ref("");
const filesSelected = ref([]);

const isHiddenVisible = computed(() => fileStore.isUnlocked);

provide("isHiddenVisible", isHiddenVisible);

const lockerTapCount = ref(0);
let lockerTapTimer = null;

const handleLockerTap = () => {
  lockerTapCount.value++;

  clearTimeout(lockerTapTimer);

  lockerTapTimer = setTimeout(() => {
    lockerTapCount.value = 0;
  }, 1500);

  if (lockerTapCount.value >= 5) {
    triggerLockerOpen();
    lockerTapCount.value = 0;
  }
}

const handleSelectedFile = (file) => {
  let fileFound = filesSelected.value.findIndex((f) => f === file.key);

  if (fileFound === -1) {
    filesSelected.value.push(file.key);
    return;
  }

  filesSelected.value.splice(fileFound, 1);
  return;
}

const handleFileUpload = async (event) => {
  try {
    const file = event.target.files?.[0];
    if (!file) return;

    await fileStore.upload(file);
  } catch (error) {
    console.error("Erro no upload:", error.message);
    alert("Erro ao realizar o upload do arquivo.");
  } finally {
    closeModal();
  }
}

const handleHiddenEnabled = async (passcode) => {
  try {
    await fileStore.unlock(passcode);
  } catch (error) {
    console.error("Erro ao desbloquear locker:", error);
  }
}

const closeModal = () => {
  show.value = false;
}

const triggerLockerOpen = () => {
  const dialog = document.getElementById("my-dialog");
  if (dialog) {
    dialog.showModal();
  }
}

const toggleTheme = () => {
  isDark.value = !isDark.value;
  if (isDark.value) {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
  }
}

const getFileTypeClass = (fileName) => {
  if (!fileName) return 'badge';
  const ext = fileName.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'badge badge-pdf';
  if (['png', 'jpg', 'jpeg', 'svg', 'webp'].includes(ext)) return 'badge badge-png';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'badge badge-zip';
  if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) return 'badge badge-doc';
  return 'badge';
}

const filteredFiles = computed(() => {
  if (!searchQuery.value) return fileStore.files;
  return fileStore.files.filter(f =>
    f.fileName.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
});

onMounted(async () => {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    isDark.value = true;
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  fileStore.lock();
});

onUnmounted(() => {
  fileStore.lock();
});

</script>

<template>
  <div class="app-container">
    <!-- Header -->
    <header class="app-header">
      <div class="logo-section">
        <span class="logo-icon">💼</span>
        <h1 class="logo-title">Athomus Locker</h1>
      </div>
      <div class="header-actions">
        <button @click="toggleTheme" class="btn btn-secondary"
          :title="isDark ? 'Ativar Tema Claro' : 'Ativar Tema Escuro'">
          {{ isDark ? '☀️' : '🌙' }}
        </button>
      </div>
    </header>

    <!-- Main Grid -->
    <div class="dashboard-grid">
      <!-- Sidebar -->
      <aside class="sidebar-panel">
        <!-- Storage Status Card -->
        <div class="card">
          <h3 class="card-title" @click="handleLockerTap" aria-readonly="true">
            <span>{{ fileStore.isUnlocked ? 'Locker 🔓' : 'Locker 🔒' }}</span>
          </h3>
          <button v-if="fileStore.isUnlocked" @click="fileStore.lock()" class="btn btn-danger btn-full">
            Bloquear 🔒
          </button>

          <p v-else>
            Arquivos
          </p>
        </div>

        <!-- Actions Card -->
        <div class="card">
          <h3 class="card-title">Gerenciar</h3>
          <button @click="show = true" class="btn btn-primary btn-full" style="margin-bottom: 0.75rem;">
            📤 Enviar Arquivo
          </button>
          <button @click="fileStore.loadFiles()" class="btn btn-secondary btn-full" :disabled="fileStore.loading">
            🔄 Atualizar Lista
          </button>
        </div>
      </aside>

      <!-- Main File Manager Area -->
      <main class="file-manager">
        <div class="action-bar">
          <h2 style="font-size: 1.25rem; font-weight: 600;">
            {{ fileStore.isUnlocked ? 'Diretório' : 'Diretório (public/)' }}
          </h2>
          <input type="text" v-model="searchQuery" placeholder="Filtrar arquivos por nome..." class="search-input" />
        </div>

        <div v-if="fileStore.loading"
          style="text-align: center; padding: 3rem; color: var(--text-secondary); background-color: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--border-radius-lg);">
          <span style="font-size: 1.5rem; display: inline-block; margin-bottom: 0.5rem;">⏳</span>
          <p>Processando transação criptográfica no S3...</p>
        </div>

        <div v-else class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th style="width: 40px;"></th>
                <th>Nome do Arquivo</th>
                <th>Extensão</th>
                <th>Tamanho</th>
                <th>Última Modificação</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredFiles.length === 0">
                <td colspan="6" style="text-align: center; padding: 4rem; color: var(--text-muted);">
                  Nenhum arquivo encontrado neste diretório.
                </td>
              </tr>
              <tr v-for="(file, index) in filteredFiles" :key="index">
                <td>
                  <input type="checkbox" @click="handleSelectedFile(file)" style="cursor: pointer;" />
                </td>
                <td>
                  <button @click="fileStore.download(file.key)" class="file-name-btn" title="Baixar e Descriptografar">
                    📄 {{ file.fileName }}
                  </button>
                </td>
                <td>
                  <span :class="getFileTypeClass(file.fileName)">
                    {{ file.fileName.split('.').pop() }}
                  </span>
                </td>
                <td>
                  {{ file.fileSize ? (file.fileSize / Math.pow(2, 20)).toFixed(2) + ' MB' : 'N/A' }}
                </td>
                <td>
                  {{ formatDate(file?.lastModified) }}
                </td>
                <td>
                  <span class="badge badge-status badge-status-ok">
                    {{ file.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>

    <!-- Upload Modal -->
    <GenericModal v-model="show" title="Enviar Arquivo Encriptado">
      <div class="form-group">
        <label class="form-label">Selecione o arquivo que deseja hospedar de forma segura:</label>
        <div class="file-dropzone" @click="$refs.fileInput.click()">
          <span style="font-size: 2rem;">📁</span>
          <div class="file-dropzone-text" style="font-weight: 500;">Clique para escolher um arquivo</div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">Ele será criptografado
            localmente no seu navegador antes do envio.</div>
        </div>
        <input type="file" ref="fileInput" @change="handleFileUpload($event)" style="display: none;" />
      </div>
      <template #footer>
        <button @click="closeModal" class="btn btn-secondary">Cancelar</button>
      </template>
    </GenericModal>

    <LockerDialog @hidden-enabled="handleHiddenEnabled"></LockerDialog>
  </div>
</template>

<style scope>
@media (max-width: 768px) {
  .dashboard-grid {
    grid-template-columns: 1fr !important;
  }

  .sidebar-panel {
    order: 1;
  }

  .file-manager {
    order: 2;
  }
}

@media (max-width: 768px) {
  .app-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
  }

  .header-actions button {
    width: 100%;
  }
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  min-width: 700px;
}

@media (max-width: 768px) {
  .action-bar {
    flex-direction: column;
    gap: 0.75rem;
    align-items: stretch;
  }

  .search-input {
    width: 100%;
  }

  .btn-full {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .logo-title {
    font-size: 1.2rem;
  }

  .card {
    padding: 1rem;
  }

  .app-container {
    padding: 0.75rem;
  }
}
</style>