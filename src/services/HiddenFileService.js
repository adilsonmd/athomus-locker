import { ListFiles } from "@/services/FileService";

class HiddenFileService {
    async authenticate(passcode) {
        return true;
    }

    async ListFileHidden(bucketName) {
        const files = await ListFiles(bucketName, "hidden");

        return files;
    }

    async PutFile(fileName, encryptedData, iv, bucketName) {
        await PutFile(fileName, encryptedData, iv, bucketName, "hidden");
    }
}

export default new HiddenFileService();