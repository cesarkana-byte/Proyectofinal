function PaymentPanel({ payment, createPayment, confirmPayment }) {
  return (
    <section className="panel payment-panel">
      <h2>Mantenimiento de la plataforma</h2>

      <p>
        Realiza un aporte de S/ 1 para apoyar la continuidad del sistema de seguridad ciudadana de Arequipa.
      </p>

      <button className="primary-button" onClick={createPayment}>
        Pagar mantenimiento S/ 1
      </button>

      {payment && (
        <div className="payment-box">
          <p>
            <strong>Proveedor:</strong> {payment.provider}
          </p>

          {payment.commerce_order && (
            <p>
              <strong>Orden:</strong> {payment.commerce_order}
            </p>
          )}

          {payment.session_id && (
            <p>
              <strong>Sesión:</strong> {payment.session_id}
            </p>
          )}

          <p>
            <strong>Estado:</strong> {payment.status}
          </p>

          {payment.checkout_url && (
            <a
              className="ghost-button"
              href={payment.checkout_url}
              target="_blank"
              rel="noreferrer"
            >
              Abrir pago en Flow
            </a>
          )}

          {payment.status === 'created' && !payment.checkout_url && (
            <button className="ghost-button" onClick={confirmPayment}>
              Confirmar pago
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default PaymentPanel;
