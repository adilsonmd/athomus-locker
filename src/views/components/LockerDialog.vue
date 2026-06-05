<script setup>
import { onMounted, onUnmounted, ref, inject, } from 'vue';

const visible = ref(false);
const passcode = ref("");

const isHiddenVisible = inject("isHiddenVisible");

const emit = defineEmits(['hiddenEnabled'])

onMounted(() => {
  window.addEventListener("keyup", openDialogHandler);
});

onUnmounted(() => {
  window.removeEventListener("keyup", openDialogHandler);
})

const openDialogHandler = (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === 'm') {
    event.preventDefault();
    visible.value = !visible.value;
    const dialog = document.getElementById("my-dialog");


    if (visible.value) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }
}

async function generateHash(senha) {
  const encoder = new TextEncoder();
  const data = encoder.encode(senha);

  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  const hashArray = Array.from(new Uint8Array(hashBuffer));

  const hashHex = hashArray
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

  return hashHex;
}

const handleSubmit = async (event) => {
  let hex = await generateHash(passcode.value);
  if (hex == import.meta.env.VITE_PASSCODE) {
    emit("hiddenEnabled", passcode.value);
  } else {
    alert("Passcode incorreto!");
  }

  passcode.value = "";
  closeDialog();
}

const closeDialog = () => {
  visible.value = false;
  const dialog = document.getElementById("my-dialog");
  if (dialog) {
    dialog.close();
  }
}
</script>

<template>
  <dialog id="my-dialog">
    <div class="dialog-content">
      <header class="dialog-header">
        <button @click="closeDialog" class="dialog-close-btn">×</button>
      </header>

      <div class="dialog-body">
        <template v-if="!isHiddenVisible">
          <form @submit.prevent="handleSubmit" class="flex-column gap-1">
            <div class="form-group">
              <label for="passcode-input" class="form-label">Passcode</label>
              <input 
                id="passcode-input" 
                type="password"
                v-model="passcode" 
                class="form-input" 
                placeholder="••••••••"
                required
                autocomplete="current-password"
                tabindex="0"
                autofocus
              />
            </div>
            <div class="dialog-footer-actions">
              <button type="button" @click="closeDialog" class="btn btn-secondary">Cancelar</button>
              <button type="submit" class="btn btn-primary">Desbloquear</button>
            </div>
          </form>
        </template>
        <template v-else>
          <div class="dialog-success-view">
            <span style="font-size: 2.5rem;">🎉</span>
            <h4 class="font-semibold" style="font-size: 1rem; color: var(--text-primary);">Locker Ativo com Sucesso!</h4>
            <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.4;">
              Você agora tem autorização em memória para descriptografar os arquivos ocultos.
            </p>
            <button @click="closeDialog" class="btn btn-primary" style="margin-top: 0.5rem; width: 100%;">Fechar</button>
          </div>
        </template>
      </div>
    </div>
  </dialog>
</template>