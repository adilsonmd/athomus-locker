<template>
    <div v-if="props.modelValue" class="modal-overlay" @click="overlayClick">
        <div class="modal" :style="{ width: props.width }" @click.stop>
            <header class="modal-header">
                <slot name="header">
                    <h3 class="modal-title">{{ props.title }}</h3>
                </slot>
                <button class="modal-close" @click="close" aria-label="Fechar">×</button>
            </header>

            <section class="modal-body">
                <slot />
            </section>

            <footer class="modal-footer">
                <slot name="footer" />
            </footer>
        </div>
    </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    title: { type: String, default: '' },
    closeOnOverlay: { type: Boolean, default: true },
    width: { type: String, default: '600px' }
})

const emit = defineEmits(['update:modelValue', 'close'])

function close() {
    emit('update:modelValue', false)
    emit('close')
}

function overlayClick(e) {
    if (!props.closeOnOverlay) return
    if (e.target === e.currentTarget) close()
}
</script>

<style scoped>
.modal-overlay {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
}

.modal {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    max-height: 90vh;
    overflow: auto;
}

.modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid #eee;
}

.modal-title {
    margin: 0;
    font-size: 1.1rem;
}

.modal-close {
    background: transparent;
    border: none;
    font-size: 1.4rem;
    cursor: pointer;
}

.modal-body {
    padding: 16px;
}

.modal-footer {
    padding: 12px 16px;
    border-top: 1px solid #eee;
    text-align: right;
}
</style>
