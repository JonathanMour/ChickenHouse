/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package model;
import java.math.BigDecimal;
import java.time.LocalDateTime;
/**
 *
 * @author jonat
 */
public class Pagamento {
    private int id;
    private int pedido_id;
    private BigDecimal valor;
    private String forma_pagamento;
    private String momento_pagamento;
    private String status_pagamento;
  private LocalDateTime dataPagamento;
    private String identificador_transacao;

    public Pagamento() {
    }

    public Pagamento(int id, int pedido_id, BigDecimal valor, String forma_pagamento, String momento_pagamento, String status_pagamento, LocalDateTime dataPagamento, String identificador_transacao) {
        this.id = id;
        this.pedido_id = pedido_id;
        this.valor = valor;
        this.forma_pagamento = forma_pagamento;
        this.momento_pagamento = momento_pagamento;
        this.status_pagamento = status_pagamento;
        this.dataPagamento = dataPagamento;
        this.identificador_transacao = identificador_transacao;
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public int getPedido_id() {
        return pedido_id;
    }

    public void setPedido_id(int pedido_id) {
        this.pedido_id = pedido_id;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public String getForma_pagamento() {
        return forma_pagamento;
    }

    public void setForma_pagamento(String forma_pagamento) {
        this.forma_pagamento = forma_pagamento;
    }

    public String getMomento_pagamento() {
        return momento_pagamento;
    }

    public void setMomento_pagamento(String momento_pagamento) {
        this.momento_pagamento = momento_pagamento;
    }

    public String getStatus_pagamento() {
        return status_pagamento;
    }

    public void setStatus_pagamento(String status_pagamento) {
        this.status_pagamento = status_pagamento;
    }

    public LocalDateTime getDataPagamento() {
        return dataPagamento;
    }

    public void setDataPagamento(LocalDateTime dataPagamento) {
        this.dataPagamento = dataPagamento;
    }

    public String getIdentificador_transacao() {
        return identificador_transacao;
    }

    public void setIdentificador_transacao(String identificador_transacao) {
        this.identificador_transacao = identificador_transacao;
    }
    
    
    
}
