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

const handleSubmit = async (event) => {
    const response = await AuthService.authenticate("athomus", passcode.value);

    if (response) {
        console.log(response);
    }
    //emit("hiddenEnabled", isAuth);

    //passcode.value = "";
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