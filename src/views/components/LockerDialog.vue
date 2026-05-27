<script setup>
import { onMounted, onUnmounted, ref, inject, } from 'vue';
import HiddenFileService from "@/services/HiddenFileService";
import AuthService from "@/services/AuthService";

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
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem;">
        <h3 style="font-size: 1.1rem; font-weight: 600; display: flex; align-items: center; gap: 0.5rem; color: var(--text-primary);">
          {{ isHiddenVisible ? '🔓 Locker Desbloqueado' : '🔒 Acesso Restrito' }}
        </h3>
        <button @click="closeDialog" style="background: none; border: none; font-size: 1.25rem; cursor: pointer; color: var(--text-secondary);">×</button>
      </header>

      <div style="padding: 0.5rem 0;">
        <template v-if="!isHiddenVisible">
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1rem; line-height: 1.4;">
            Insira o seu passcode corporativo para derivar a chave de decodificação AES-GCM localmente em memória.
          </p>
          <form @submit.prevent="handleSubmit" style="display: flex; flex-direction: column; gap: 1rem;">
            <div class="form-group">
              <label for="passcode-input" class="form-label">Passcode Secreto</label>
              <input 
                id="passcode-input" 
                type="password" 
                v-model="passcode" 
                class="form-input" 
                placeholder="••••••••"
                required
                autocomplete="current-password"
              />
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem;">
              <button type="button" @click="closeDialog" class="btn btn-secondary">Cancelar</button>
              <button type="submit" class="btn btn-primary">Desbloquear</button>
            </div>
          </form>
        </template>
        <template v-else>
          <div style="text-align: center; padding: 1.5rem 0; display: flex; flex-direction: column; gap: 0.75rem; align-items: center;">
            <span style="font-size: 2.5rem;">🎉</span>
            <h4 style="font-size: 1rem; font-weight: 600; color: var(--text-primary);">Locker Ativo com Sucesso!</h4>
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