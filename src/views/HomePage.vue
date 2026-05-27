<script setup>
import { ref, onMounted, provide, onUnmounted } from "vue";
import { uploadEncryptedFile } from "@/utils/EncryptFile";
import { downloadAndDecryptFile } from "@/utils/DecrypFile";
import { ListFiles, PutFile, GetFile } from "@/services/FileService";

import { formatDate } from "@/utils/DateUtil";

import GenericModal from "./components/GenericModal.vue";
import LockerDialog from "./components/LockerDialog.vue";
import HiddenFileService from "@/services/HiddenFileService.js";

const show = ref(false);
const files = ref([]);
const filesSelected = ref([]);
const processando = ref(false);
const isHiddenVisible = ref(false);

const handleSelectedFile = (file) => {
    let fileFound = filesSelected.value.findIndex((f) => f === file.key);

    if (fileFound === -1) {
        filesSelected.value.push(file.key);
        return;
    }

    filesSelected.value.splice(fileFound, 1);
    return;
}

const sendFile = async (file, folder) => {
    const { encryptedData, iv } = await uploadEncryptedFile(file);

    // FileService.PutFile
    await PutFile(file.name, encryptedData, iv, import.meta.env.VITE_AWS_BUCKET_NAME, folder);

    // Adiciona na lista ao final.
    files.value.push({ fileName: file.name, fileSize: file.size, lastModified: new Date(), status: 'pend' });
}

const handleFileUpload = async (event) => {
    try {
        const file = event.target.files?.[0];
        if (!file) return;

        if (isHiddenVisible.value === true) {
            sendFile(file, 'hidden');
        } else {
            sendFile(file, 'public')
        }
    } catch (error) {
        console.error("Erro", error.message);
    } finally {
        closeModal();
        //clearVisibility();
    }
}

const handleFileDownload = async (nomeDoArquivoNoS3) => {
    processando.value = true;
    try {
        const bucket = import.meta.env.VITE_AWS_BUCKET_NAME;

        const response = await GetFile(nomeDoArquivoNoS3, bucket);

        // 1. Executa o download e a descriptografia local
        const arquivoDescriptografadoBlob = await downloadAndDecryptFile(response);

        // 2. Opção A: Forçar o navegador a baixar o arquivo original para o computador
        const url = window.URL.createObjectURL(arquivoDescriptografadoBlob);
        const link = document.createElement('a');
        link.href = url;

        // Extrai apenas o nome final do arquivo para salvar correto
        link.download = nomeDoArquivoNoS3.split('/').pop();

        document.body.appendChild(link);
        link.click();

        // Limpeza de memória
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        /* // Opção B: Se o arquivo for uma imagem e você só quiser exibir na tela:
        exibindoImagem.value = window.URL.createObjectURL(arquivoDescriptografadoBlob);
        */
    } catch (error) {
        console.error("Falha ao abrir arquivo:", error);
        alert("Erro ao descriptografar o arquivo. Chave inválida ou arquivo corrompido.");
    } finally {
        processando.value = false;
    }

}

const handleListFiles = async () => {
    // FileService.ListFiles
    clearVisibility();

    const myFiles = await ListFiles(import.meta.env.VITE_AWS_BUCKET_NAME);

    files.value = myFiles;
}

const handleHiddenEnabled = async () => {
    isHiddenVisible.value = true;

    const myFiles = await HiddenFileService.ListFileHidden(import.meta.env.VITE_AWS_BUCKET_NAME);

    files.value = myFiles;
}

const closeModal = () => {
    show.value = false;
}

onMounted(async () => {
    clearVisibility();

    await handleListFiles();
});

onUnmounted(() => {
    files.value = [];
    clearVisibility();
})

const clearVisibility = () => {
    isHiddenVisible.value = false;
}
provide("isHiddenVisible", isHiddenVisible);

</script>

<template>
    <h1>Arquivos<span v-if="isHiddenVisible">🔓</span></h1>

    <div>

        <div>
            <button @click="handleListFiles()">Refresh</button>
        </div>

        <div>
            <button @click="show = true">Abrir modal</button>
        </div>

    </div>

    <table>
        <thead>
            <tr>
                <th></th>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Tamanho</th>
                <th>Criado</th>
                <th>status</th>
            </tr>
        </thead>
        <tbody>
            <template v-for="(file, index) in files" :key="index">

                <tr :class="{ selected: file.selected }">
                    <td>
                        <input type="checkbox" @click="handleSelectedFile(file)" />
                    </td>
                    <td>
                        <button @click="handleFileDownload(file.key)" class="">
                            {{ file.fileName }}
                        </button>
                    </td>
                    <td>{{ file.fileType }}</td>
                    <td>{{ file.fileSize }}</td>
                    <td>{{ formatDate(file?.lastModified) }}</td>
                    <td>{{ file.status }}</td>
                </tr>
            </template>
        </tbody>
    </table>

    <GenericModal v-model="show" title="Upload arquivo">

        <!-- <button>Enviar arquivo</button> -->
        <input type="file" @change="handleFileUpload($event)">

    </GenericModal>
    <LockerDialog @hidden-enabled="handleHiddenEnabled"></LockerDialog>
</template>