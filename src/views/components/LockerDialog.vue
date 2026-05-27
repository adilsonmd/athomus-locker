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

    console.log(hashHex);

    return hashHex;
}

const handleSubmit = async (event) => {
    let hex = await generateHash();
    if (hex == import.meta.env.VITE_PASSCODE) {
        emit("hiddenEnabled", true);
    } else {
        alert("Nope");
    }

    passcode.value = "";
    const dialog = document.getElementById("my-dialog");
    dialog.close();

}
</script>

<template>
    <div>
        <div>
            <dialog id="my-dialog">
                <template v-if="!isHiddenVisible">
                    <form @submit.prevent="handleSubmit">
                        <label for="passcode-input">Passcode</label>
                        <input id="passcode-input" type="password" v-model="passcode">
                    </form>
                </template>
                <template v-else>
                    <p>Parabens</p>
                </template>
            </dialog>
        </div>
    </div>
</template>