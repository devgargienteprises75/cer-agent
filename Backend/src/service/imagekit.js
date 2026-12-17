import ImageKit, { toFile } from '@imagekit/nodejs';
import config from '../config/config.js';

const client = new ImageKit({
    privateKey: config.IMAGEKIT_PRIVATE_KEY
})

async function saveImage({buffer, fileName}){
    const file = await client.files.upload({
        file: await toFile(Buffer.from(buffer), "file"),
        fileName: `new-req-${fileName}`,
        folder: "CER"
    })

    return file;
}

export default saveImage;