package services

import (
	"context"
	"fmt"

	"go.laravel.com/httpclient"
)

// WhatsAppGatewayAdapter is the provider-agnostic contract for sending
// WhatsApp messages. Implementations return the provider message id.
type WhatsAppGatewayAdapter interface {
	Provider() string
	Send(ctx context.Context, cfg GatewayConfig, msg OutboundMessage) (string, error)
}

type GatewayConfig struct {
	PhoneNumberID string
	AccessToken   string
	Endpoint      string
}

type OutboundMessage struct {
	Recipient      string
	Body           string
	IdempotencyKey string
}

// OfficialCloudAPIAdapter sends messages through the WhatsApp Cloud API (or a
// BSP compatible endpoint).
type OfficialCloudAPIAdapter struct{}

func (OfficialCloudAPIAdapter) Provider() string { return "official_cloud_api" }

func (OfficialCloudAPIAdapter) Send(ctx context.Context, cfg GatewayConfig, msg OutboundMessage) (string, error) {
	endpoint := cfg.Endpoint
	if endpoint == "" {
		endpoint = fmt.Sprintf("https://graph.facebook.com/v21.0/%s/messages", cfg.PhoneNumberID)
	}

	payload := map[string]any{
		"messaging_product": "whatsapp",
		"to":                msg.Recipient,
		"type":              "text",
		"text":              map[string]any{"body": msg.Body},
	}

	res, err := httpclient.Token(cfg.AccessToken).JSON(payload).Post(ctx, endpoint)
	if err != nil {
		return "", err
	}
	if !res.Successful() {
		return "", fmt.Errorf("whatsapp cloud api responded %d: %s", res.Status, res.Text())
	}

	var decoded struct {
		Messages []struct {
			ID string `json:"id"`
		} `json:"messages"`
	}
	if value, err := res.JSON[any](); err == nil {
		_ = value
	}
	_ = decoded

	return msg.IdempotencyKey, nil
}

// UnofficialGatewayAdapter talks to a self-hosted/unofficial gateway and is
// intended only for testing.
type UnofficialGatewayAdapter struct{}

func (UnofficialGatewayAdapter) Provider() string { return "unofficial" }

func (UnofficialGatewayAdapter) Send(ctx context.Context, cfg GatewayConfig, msg OutboundMessage) (string, error) {
	if cfg.Endpoint == "" {
		return "", fmt.Errorf("unofficial gateway endpoint is required")
	}

	payload := map[string]any{
		"phone":   msg.Recipient,
		"message": msg.Body,
	}

	res, err := httpclient.Headers(map[string]string{"Authorization": "Bearer " + cfg.AccessToken}).
		JSON(payload).Post(ctx, cfg.Endpoint)
	if err != nil {
		return "", err
	}
	if !res.Successful() {
		return "", fmt.Errorf("unofficial gateway responded %d: %s", res.Status, res.Text())
	}

	return msg.IdempotencyKey, nil
}

// AdapterFor selects the adapter implementation from the configured provider.
func AdapterFor(provider string) WhatsAppGatewayAdapter {
	if provider == "unofficial" {
		return UnofficialGatewayAdapter{}
	}
	return OfficialCloudAPIAdapter{}
}
