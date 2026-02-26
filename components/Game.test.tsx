import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Game from './Game';

describe('Game Component', () => {
    it('renders without crashing', () => {
        render(<Game />);
        // Check for title in Menu
        expect(screen.getByText('Sunny Sprinter')).toBeInTheDocument();
        // Check for instructions
        expect(screen.getByText(/Run, jump, and salto/i)).toBeInTheDocument();
    });
});
