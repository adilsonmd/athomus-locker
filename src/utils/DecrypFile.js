export function getEncriptionKey() {
    // Gera 32 bytes de pura aleatoriedade criptográfica
    const key = import.meta.env.VITE_HEX_KEY;
    return key;
}

/**
 * Baixa um arquivo criptografado do S3 e o descriptografa localmente no navegador
 * @param {string} fileKey - O caminho/chave do arquivo no S3 (ex: 'public/foto.png')
 * @param {string} rawKeyHex - A mesma chave hexadecimal de 64 caracteres usada no upload
 * @param {Object} creds - Credenciais temporárias da AWS

 * @returns {Promise<Blob>} O arquivo original descriptografado como um Blob
 */

export async function downloadAndDecryptFile(awsResponse) {
    console.log(awsResponse);
    // 3. Recupera o IV que salvamos nos metadados durante o upload
    // O S3 retorna os metadados personalizados em letras minúsculas
    const ivMeta = awsResponse.Metadata["x-amz-meta-crypto-iv"];
    if (!ivMeta) {
        throw new Error("Este arquivo não possui o vetor de inicialização (IV) nos metadados.");
    }
    const iv = new Uint8Array(JSON.parse(ivMeta));

    // 4. Converte o corpo da resposta (Stream) em um ArrayBuffer
    // No navegador, a forma mais segura de ler o stream do SDK v3 é via transformToByteArray
    const encryptedBytes = await awsResponse.Body.transformToByteArray();

    // 5. Prepara a Chave Criptográfica Hexadecimal (transformando de volta para 32 bytes)
    const keyBytes = new Uint8Array(
        getEncriptionKey.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
    );

    console.log("Erro aqui? 1");
    const cryptoKey = await window.crypto.subtle.importKey(
        "raw",
        keyBytes,
        { name: "AES-GCM" },
        false,
        ["decrypt"] // Autoriza a operação de descriptografia
    );

    console.log("Erro aqui? 2");

    // 6. DESCRIPTOGRAFIA REAL (Roda nativamente no motor do navegador)
    const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        cryptoKey,
        encryptedBytes
    );

    console.log("Erro aqui? 3");
    // 7. Descobre o ContentType original (se foi salvo no upload) ou define um padrão
    const contentType = awsResponse.ContentType || "application/octet-stream";

    // Retorna o arquivo descriptografado como um Blob pronto para consumo
    return new Blob([decryptedBuffer], { type: contentType });
}