import { S3Client, PutObjectCommand, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";

const createS3Client = () => {
    return new S3Client({
        region: import.meta.env.VITE_AWS_DEFAULT_REGION,
        credentials: {
            accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID,
            secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY,
        }
    });
}

export const ListFiles = async (bucketName, prefix = "public") => {
    // 1. Inicializa o cliente padrão do S3

    const s3Client = createS3Client();

    // 2. Prepara o comando de listagem
    const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix, // Se quiser listar tudo da "pasta" uploads/, passe 'uploads/'
    });

    try {
        // 3. Executa o comando na AWS
        const response = await s3Client.send(command);

        // Se o bucket estiver vazio, 'Contents' virá indefinido
        if (!response.Contents) {
            return [];
        }

        // 4. Mapeia a resposta para um formato amigável para o seu componente Vue
        return response.Contents.map((arquivo) => ({
            key: arquivo.Key,           // Caminho completo do arquivo no S3 (ex: 'uploads/foto.png')
            fileName: arquivo.Key.split('/').pop(), // Apenas o nome do arquivo (ex: 'foto.png')
            fileSize: arquivo.Size,         // Tamanho em bytes
            lastModified: arquivo.LastModified, // Objeto Date com a última modificação,
            status: 'ok'
        }));

    } catch (error) {
        console.error("Erro ao listar arquivos do S3:", error);
        throw error;
    }
}

export const PutFile = async (fileName, encryptedData, iv, bucketName, folder = 'public') => {
    // 2. Inicializa o S3 Client padrão da AWS
    console.log(`Sera armazenado em: ${folder}/${Date.now()}-${fileName}`);

    const s3Client = createS3Client();

    // 3. Envia o arquivo criptografado para o S3
    // Guardamos o IV nos metadados do objeto para o download saber como abrir
    await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: `${folder}/${Date.now()}-${fileName}`,
        Body: encryptedData,
        ContentType: "application/octet-stream", // Payload agora é binário puro
        Metadata: {
            "crypto-iv": JSON.stringify(iv) // O IV não é secreto, pode ir nos metadados
        }
    }));

    console.log("Envio OK");
}

export const GetFile = async (fileKey, bucketName) => {
    const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: fileKey,
        Range: "bytes=0-", // Força o download de todo o arquivo, impedindo que o Safari/navegadores móveis façam requisições de range parciais automáticas (como bytes=0-1) ao detectar extensões de mídia como .mp4
    });

    try {
        const s3Client = createS3Client();

        // O S3 já entrega o arquivo DESENCRIPTADO aqui no "Body"
        const response = await s3Client.send(command);

        // O Body vem como um Stream. Você pode transformá-lo em string, buffer ou enviar pro front
        return response;
    } catch (error) {
        console.error("Erro ao baixar:", error);
        throw error;
    }
}