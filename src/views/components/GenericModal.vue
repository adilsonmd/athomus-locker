<template>
    <div v-if="props.modelValue" class="modal-overlay" @click="overlayClick">
        <div class="modal" :style="{ width: '100%', maxWidth: props.width }" @click.stop>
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
    background: rgba(0, 0, 0, 0.4);
    z-index: 1000;
    backdrop-filter: blur(4px);
}

.modal {
    background: var(--bg-surface);
    color: var(--text-primary);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-lg);
    max-height: 90vh;
    overflow: auto;
    display: flex;
    flex-direction: column;
}

.modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid var(--border-color);
}

.modal-title {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
}

.modal-close {
    background: transparent;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: var(--text-secondary);
}

.modal-close:hover {
    color: var(--text-primary);
}

.modal-body {
    padding: 1.5rem;
}

.modal-footer {
    padding: 1rem 1.5rem;
    border-top: 1px solid var(--border-color);
    text-align: right;
    background-color: var(--bg-surface-hover);
}
</style>
