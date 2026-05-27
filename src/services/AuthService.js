import axios from "axios";
class AuthService {

    async authenticate(username, password) {
        try {

            const response = await axios.post("https://api.athomushub.com.br/auth", { username, password });

            return response.data;
        } catch (error) {
            console.error(error.message);
        }
    }
}

export default new AuthService();