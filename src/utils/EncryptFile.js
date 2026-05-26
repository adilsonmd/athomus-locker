// cryptoS3Service.js
export function getEncriptionKey() {
    // Gera 32 bytes de pura aleatoriedade criptográfica
    const key = import.meta.env.VITE_HEX_KEY;
    return key;
}

/**
 * Criptografa um arquivo localmente usando a Web Crypto API (AES-GCM)
 */
async function encryptFile(file) {
    // 1. Converte a string da chave para um formato aceito pela API
    // Converte a string Hexadecimal de 64 caracteres de volta para os 32 bytes originais

    const rawKeyHex = getEncriptionKey();

    const keyBytes = new Uint8Array(
        rawKeyHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
    );

    const cryptoKey = await window.crypto.subtle.importKey(
        "raw",
        keyBytes,
        { name: "AES-GCM" },
        false,
        ["encrypt"]
    );

    // 2. Cria um Vetor de Inicialização (IV) aleatório
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // 3. Lê o arquivo como ArrayBuffer
    const fileBuffer = await file.arrayBuffer();

    // 4. Criptografa os dados
    const encryptedBuffer = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        cryptoKey,
        fileBuffer
    );

    return {
        encryptedData: new Uint8Array(encryptedBuffer),
        iv: Array.from(iv) // Transforma em array comum para salvar nos metadados do S3
    };
}

/**
 * Função principal para criptografar e enviar para o S3
 */
export async function uploadEncryptedFile(file) {
    // 1. Criptografa o arquivo localmente
    const { encryptedData, iv } = await encryptFile(file);

    return { encryptedData, iv };
}