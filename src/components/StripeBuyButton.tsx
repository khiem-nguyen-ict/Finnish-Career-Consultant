import { useEffect } from "react";

export default function StripeBuyButton() {
  useEffect(() => {
    if (
      !document.querySelector(
        'script[src="https://js.stripe.com/v3/buy-button.js"]',
      )
    ) {
      const script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/buy-button.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  return (
    <div className="flex justify-center">
      <stripe-buy-button
        buy-button-id="buy_btn_1T7TfgCaZvufzT3gD8qKI91a"
        publishable-key="pk_live_51SEkk1CaZvufzT3gwRGabMcW7Xog0ESo6AgEnHTqQ0On18uw8OFt1jc6i1muQEqZLbAg6Sb52V5nyBeYjrVaP4fk00BR0WuJXS"
      />
      <p className="text-[14px] text-center text-black/50 max-w-md leading-relaxed">
        <strong>Support:</strong> If this app helped you, please buy me a coffee
        ☕ to support further development. <br />
        <strong>How it works:</strong> This is a one-time payment to unlock and
        download your AI-optimized CV and Cover Letter for a single application
        session. Each new download requires a one-time payment to cover AI
        processing costs. <br />
        <strong>Privacy:</strong> We do not store your card details locally or
        on our servers. Please enter your card information manually or use your
        browser’s autofill. <br />
        <strong>Pro tip:</strong> Install the MatchLens Chrome Extension to sync
        your updates directly to LinkedIn.
      </p>
    </div>
  );
}
