export function HandleHtmlFile(event) {
    const file = event.target.files?.[0];
    if (!file) return null;

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const originalName = file.name;
            const lastDot = originalName.lastIndexOf('.');
            const fileName = lastDot !== -1 ? originalName.substring(0, lastDot) : originalName;
            const fileType = lastDot !== -1 ? originalName.substring(lastDot + 1) : '';

            const fileObj = {
                key: `${fileName}-${Date.now()}`,
                selected: false,
                fileName,
                fileType,
                fileSize: (file.size / 1024).toFixed(2),
                createTime: new Date(),
                status: 'pending'
            };

            resolve(fileObj);
        };

        reader.onerror = () => reject(new Error('Erro ao ler o arquivo'));
        reader.readAsArrayBuffer(file);
    });
}
