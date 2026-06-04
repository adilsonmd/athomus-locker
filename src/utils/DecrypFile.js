export function getEncriptionKey() {
    const key = import.meta.env.VITE_HEX_KEY;
    return key;
}

/**
 * Deriva uma chave AES-GCM 256 bits a partir do passcode usando PBKDF2 ou
 * importa a chave estática hexadecimal do .env para descriptografia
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
            ["decrypt"]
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
            ["decrypt"]
        );
    }
}

/**
 * Baixa um arquivo criptografado do S3 e o descriptografa localmente no navegador
 */
export async function downloadAndDecryptFile(awsResponse, passcode = null) {
    // 3. Recupera o IV que salvamos nos metadados durante o upload
    // O S3 retorna os metadados personalizados em letras minúsculas
    const ivMeta = awsResponse.Metadata["crypto-iv"];
    if (!ivMeta) {
        throw new Error("Este arquivo não possui o vetor de inicialização (IV) nos metadados.");
    }
    const iv = new Uint8Array(JSON.parse(ivMeta));

    // 4. Converte o corpo da resposta (Stream) em um ArrayBuffer
    // No navegador, a forma mais segura de ler o stream do SDK v3 é via transformToByteArray
    const encryptedBytes = await awsResponse.Body.transformToByteArray();

    // 5. Prepara a Chave Criptográfica correta (estática ou derivada)
    const cryptoKey = await getCryptoKey(passcode);

    // Evita problemas de desalinhamento de buffer ou offsets parciais em TypedArrays
    // (como Uint8Array retornado por transformToByteArray) no Safari/WebKit e navegadores mobile.
    // Passamos um ArrayBuffer limpo que contém exatamente os bytes criptografados.
    const cleanEncryptedBuffer = encryptedBytes.buffer.slice(
        encryptedBytes.byteOffset,
        encryptedBytes.byteOffset + encryptedBytes.byteLength
    );

    // 6. DESCRIPTOGRAFIA REAL (Roda nativamente no motor do navegador)
    const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        cryptoKey,
        cleanEncryptedBuffer
    );

    // 7. Descobre o ContentType original ou define um padrão
    const contentType = "application/octet-stream";

    // Retorna o arquivo descriptografado como um Blob pronto para consumo
    return new Blob([decryptedBuffer], { type: contentType });
}