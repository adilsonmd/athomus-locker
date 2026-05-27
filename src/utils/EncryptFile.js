// cryptoS3Service.js
export function getEncriptionKey() {
    const key = import.meta.env.VITE_HEX_KEY;
    return key;
}

/**
 * Deriva uma chave AES-GCM 256 bits a partir do passcode usando PBKDF2 ou
 * importa a chave estática hexadecimal do .env
 */
async function getCryptoKey(passcode) {
    if (passcode) {
        const encoder = new TextEncoder();
        const passwordBytes = encoder.encode(passcode);
        const salt = encoder.encode("AthomusLockerSaltDeterministicStaticKey"); // Salt estático determinístico

        const baseKey = await window.crypto.subtle.importKey(
            "raw",
            passwordBytes,
            "PBKDF2",
            false,
            ["deriveKey"]
        );

        return await window.crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: salt,
                iterations: 100000,
                hash: "SHA-256"
            },
            baseKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt"]
        );
    } else {
        const rawKeyHex = getEncriptionKey();
        const keyBytes = new Uint8Array(
            rawKeyHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
        );

        return await window.crypto.subtle.importKey(
            "raw",
            keyBytes,
            { name: "AES-GCM" },
            false,
            ["encrypt"]
        );
    }
}

/**
 * Criptografa um arquivo localmente usando a Web Crypto API (AES-GCM)
 */
async function encryptFile(file, passcode = null) {
    const cryptoKey = await getCryptoKey(passcode);

    // Cria um Vetor de Inicialização (IV) aleatório de 12 bytes (padrão recomendado para GCM)
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Lê o arquivo como ArrayBuffer
    const fileBuffer = await file.arrayBuffer();

    // Criptografa os dados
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
export async function uploadEncryptedFile(file, passcode = null) {
    const { encryptedData, iv } = await encryptFile(file, passcode);
    return { encryptedData, iv };
}