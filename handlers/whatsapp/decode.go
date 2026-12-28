package whatsapp

import "encoding/json/v2"

func decodeJSON(body []byte, v any) error {
	return json.Unmarshal(body, v)
}
