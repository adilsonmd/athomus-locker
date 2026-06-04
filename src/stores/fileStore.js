import { defineStore } from 'pinia';
import { ListFiles, PutFile, GetFile } from '@/services/FileService';
import HiddenFileService from '@/services/HiddenFileService';
import { uploadEncryptedFile } from '@/utils/EncryptFile';
import { downloadAndDecryptFile } from '@/utils/DecrypFile';

export const useFileStore = defineStore('fileStore', {
  state: () => ({
    files: [],
    loading: false,
    isUnlocked: false,
    passcode: '', // Armazenado temporariamente para derivar as chaves de criptografia na Etapa 2
  }),
  
  actions: {
    async loadFiles() {
      this.loading = true;
      try {
        const bucketName = import.meta.env.VITE_AWS_BUCKET_NAME;
        if (this.isUnlocked) {
          this.files = await HiddenFileService.ListFileHidden(bucketName);
        } else {
          this.files = await ListFiles(bucketName, 'public');
        }
      } catch (error) {
        console.error("Erro ao listar arquivos do S3:", error);
      } finally {
        this.loading = false;
      }
    },

    async upload(file) {
      this.loading = true;
      try {
        const bucketName = import.meta.env.VITE_AWS_BUCKET_NAME;
        const folder = this.isUnlocked ? 'hidden' : 'public';
        
        // Criptografar o arquivo localmente
        const { encryptedData, iv } = await uploadEncryptedFile(file, this.isUnlocked ? this.passcode : null);
        
        // Enviar o arquivo para o S3
        await PutFile(file.name, encryptedData, iv, bucketName, folder);
        
        // Atualizar lista
        await this.loadFiles();
      } catch (error) {
        console.error("Erro no upload do arquivo:", error);
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async download(fileKey) {
      this.loading = true;
      try {
        const bucketName = import.meta.env.VITE_AWS_BUCKET_NAME;
        const response = await GetFile(fileKey, bucketName);
        
        // Descriptografar localmente no navegador
        const isHidden = fileKey.startsWith('hidden/');
        const decryptedBlob = await downloadAndDecryptFile(response, isHidden ? this.passcode : null);
        
        // Forçar download no navegador
        const url = window.URL.createObjectURL(decryptedBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileKey.split('/').pop().replace(/\.enc$/, '');

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Falha ao abrir arquivo:", error);
        throw error;
      } finally {
        this.loading = false;
      }
    },

    unlock(passcode) {
      this.isUnlocked = true;
      this.passcode = passcode;
      return this.loadFiles();
    },

    lock() {
      this.isUnlocked = false;
      this.passcode = '';
      this.files = [];
      return this.loadFiles();
    }
  }
});
