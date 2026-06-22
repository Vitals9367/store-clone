import axios from "axios";
import { HTTP_USER_AGENT } from "@api/common/http.constants";

export const httpClient = axios.create({
  headers: { "User-Agent": HTTP_USER_AGENT },
  timeout: 30_000,
});
